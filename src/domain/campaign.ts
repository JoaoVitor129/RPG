import { z } from "zod";

const text = z.string();
const count = z.number().int().nonnegative();
const resource = z
  .object({ current: count, max: count })
  .refine((r) => r.current <= r.max);
const asset = z
  .string()
  .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/)
  .max(8_000_000);
const name = z.string().trim().min(1).max(120);
const id = z.string().min(1);
const agent = z.object({
  id,
  name,
  nex: count.max(100),
  hp: resource.nullable(),
  effort: resource.nullable(),
  sanity: resource.nullable(),
});
const session = z.object({
  id,
  title: name,
  summary: text,
  objectives: z.array(text),
});
const npc = z.object({
  id,
  name,
  role: text,
  age: count.nullable(),
  secret: text,
});
const evidence = z.object({
  id,
  title: name,
  type: text,
  publicText: text,
  secret: text,
  revealed: z.boolean(),
});
const stage = z.object({ name, consequence: text.default("") });
const meter = z
  .object({
    id,
    name,
    value: count,
    stages: z.array(stage).min(1),
    history: z.array(z.object({ value: count, at: text })).default([]),
  })
  .refine((m) => m.value < m.stages.length);
const location = z.object({
  id,
  name,
  x: count.max(100),
  y: count.max(100),
  hidden: z.boolean(),
});
const creature = z.object({
  id,
  name,
  vd: count.nullable(),
  hp: count.nullable(),
  defense: count.nullable(),
  elements: z.array(text),
  description: text,
  details: z.string().default(""),
});

export const campaignSchema = z
  .object({
    id,
    name,
    description: text,
    publicStory: text,
    secretStory: text,
    cover: z.union([asset, z.literal("harvest")]).nullable(),
    status: z.enum(["active", "archived"]),
    createdAt: text,
    system: text,
    region: text,
    referenceVd: count,
    cycle: count.min(1),
    elements: z.array(text),
    day: count.min(1),
    period: count.max(3),
    activeSession: id.nullable(),
    sessions: z.array(session),
    agents: z.array(agent),
    npcs: z.array(npc),
    evidence: z.array(evidence),
    creatures: z.array(creature),
    locations: z.array(location),
    meters: z.array(meter),
    events: z.array(text),
    eventTable: name.default("Eventos de terror"),
    timeline: z.array(z.object({ day: count.min(1), title: name })),
    revelations: z.array(
      z.object({ title: name, sources: z.array(text).min(3) }),
    ),
    notes: z.array(z.object({ id, body: text, at: text })),
    activity: z.array(z.object({ body: text, at: text })),
  })
  .superRefine((campaign, context) => {
    const groups = [
      "sessions",
      "agents",
      "npcs",
      "evidence",
      "creatures",
      "locations",
      "meters",
      "notes",
    ] as const;
    for (const group of groups) {
      const ids = campaign[group].map((record) => record.id);
      if (new Set(ids).size !== ids.length)
        context.addIssue({
          code: "custom",
          path: [group],
          message: "IDs repetidos.",
        });
    }
    if (
      campaign.activeSession &&
      !campaign.sessions.some(
        (session) => session.id === campaign.activeSession,
      )
    ) {
      context.addIssue({
        code: "custom",
        path: ["activeSession"],
        message: "Sessão inválida.",
      });
    }
    if (campaign.day > campaign.cycle)
      context.addIssue({
        code: "custom",
        path: ["day"],
        message: "Dia fora do ciclo.",
      });
  });

export type Campaign = z.infer<typeof campaignSchema>;
export type Meter = Campaign["meters"][number];
export type Evidence = Campaign["evidence"][number];
export const periods = ["Manhã", "Tarde", "Noite", "Madrugada"];
export const campaignEnvelope = z.object({
  format: z.literal("ordo-campaign"),
  version: z.literal(1),
  campaign: campaignSchema,
});
export const makeId = () => crypto.randomUUID();

export function blankCampaign(): Campaign {
  return {
    id: makeId(),
    name: "Nova campanha",
    description: "",
    publicStory: "",
    secretStory: "",
    cover: null,
    status: "active",
    createdAt: new Date().toISOString(),
    system: "Ordem Paranormal",
    region: "",
    referenceVd: 0,
    cycle: 7,
    elements: [],
    day: 1,
    period: 0,
    activeSession: null,
    sessions: [],
    agents: [],
    npcs: [],
    evidence: [],
    creatures: [],
    locations: [],
    meters: [],
    events: [],
    eventTable: "Eventos de terror",
    timeline: [],
    revelations: [],
    notes: [],
    activity: [],
  };
}
export function changeMeter(meter: Meter, delta: number): Meter {
  const value = Math.max(
    0,
    Math.min(meter.stages.length - 1, meter.value + delta),
  );
  return value === meter.value
    ? meter
    : {
        ...meter,
        value,
        history: [...meter.history, { value, at: new Date().toISOString() }],
      };
}

export function advanceClock(
  campaign: Campaign,
  wholeDay: boolean,
): Pick<Campaign, "day" | "period"> {
  if (wholeDay || campaign.period === periods.length - 1) {
    return campaign.day < campaign.cycle
      ? { day: campaign.day + 1, period: 0 }
      : { day: campaign.day, period: campaign.period };
  }
  return { day: campaign.day, period: campaign.period + 1 };
}

export function parseCampaign(file: string): Campaign {
  return campaignEnvelope.parse(JSON.parse(file)).campaign;
}

export function serializeCampaign(campaign: Campaign): string {
  return JSON.stringify(
    { format: "ordo-campaign", version: 1, campaign },
    null,
    2,
  );
}
