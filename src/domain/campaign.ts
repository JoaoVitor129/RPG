import { z } from "zod";

import {
  agentSchema,
  asset,
  count,
  creatureSchema,
  id,
  itemSchema,
  name,
  npcSchema,
  text,
} from "./sheets";
import { rollEntrySchema } from "./dice";
import { combatSchema } from "./combat";
import { evidenceSchema } from "./evidence";
import { defaultLegacyMap, locationSchema, mapSchema } from "./cartography";
import { boardSchema, seedBoard } from "./investigation";
import {
  legacyEvents,
  sessionSchema,
  meterSchema,
  noteSchema,
  timelineSchema,
  eventTableSchema,
} from "./narrative";
export { changeMeter, periods, type Meter } from "./narrative";
import { periods } from "./narrative";
export type { Evidence } from "./evidence";

const campaignRecord = z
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
    sessions: z.array(sessionSchema),
    agents: z.array(agentSchema),
    npcs: z.array(npcSchema),
    evidence: z.array(evidenceSchema),
    creatures: z.array(creatureSchema),
    items: z.array(itemSchema).default([]),
    rolls: z.array(rollEntrySchema).default([]),
    combats: z.array(combatSchema).default([]),
    locations: z.array(locationSchema),
    maps: z.array(mapSchema).default([]),
    board: boardSchema.prefault({}),
    meters: z.array(meterSchema),
    eventTables: z.array(eventTableSchema).default([]),
    timeline: z.array(timelineSchema),
    revelations: z.array(z.object({ title: name, sources: z.array(text) })),
    notes: z.array(noteSchema),
    activity: z.array(z.object({ body: text, at: text })),
  })
  .superRefine((campaign, context) => {
    if (
      campaign.combats.filter((item) => item.frame.status !== "ended").length >
      1
    ) {
      context.addIssue({
        code: "custom",
        path: ["combats"],
        message: "Uma campanha só pode ter um combate aberto.",
      });
    }
    if (
      new Set(campaign.sessions.map((session) => session.number)).size !==
      campaign.sessions.length
    )
      context.addIssue({
        code: "custom",
        path: ["sessions"],
        message: "Números de sessão repetidos.",
      });
    const groups = [
      "sessions",
      "agents",
      "npcs",
      "evidence",
      "creatures",
      "items",
      "rolls",
      "combats",
      "locations",
      "maps",
      "meters",
      "timeline",
      "eventTables",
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

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeLegacyRecords(value: unknown): unknown {
  if (!record(value)) return value;
  const next = { ...value };
  if (!("maps" in value) && Array.isArray(value.locations))
    next.maps = defaultLegacyMap(value.locations);
  if (!("board" in value))
    next.board = seedBoard(value.evidence, value.revelations);
  if (Array.isArray(value.sessions)) {
    const used = new Set(
      value.sessions.flatMap((session) =>
        record(session) && typeof session.number === "number"
          ? [session.number]
          : [],
      ),
    );
    let number = 1;
    next.sessions = value.sessions.map((session) => {
      if (!record(session) || "number" in session) return session;
      while (used.has(number)) number++;
      return { ...session, number: number++ };
    });
  }
  if (Array.isArray(value.timeline)) {
    const used = new Set(
      value.timeline.flatMap((entry) =>
        record(entry) && typeof entry.id === "string" ? [entry.id] : [],
      ),
    );
    let index = 1;
    next.timeline = value.timeline.map((entry) => {
      if (!record(entry) || "id" in entry) return entry;
      while (used.has("timeline-" + index)) index++;
      return { ...entry, id: "timeline-" + index++ };
    });
  }
  if (Array.isArray(value.meters))
    next.meters = value.meters.map((meter) => {
      if (!record(meter) || "min" in meter || !Array.isArray(meter.stages))
        return meter;
      return {
        ...meter,
        min: 0,
        max: meter.stages.length - 1,
        initial: 0,
        color: meter.id === "manifestacao" ? "#ad7fd0" : "#d46c77",
        stages: meter.stages.map((stage, index) =>
          record(stage) ? { ...stage, at: index } : stage,
        ),
      };
    });
  if (!("eventTables" in value) && "events" in value) {
    next.eventTables =
      Array.isArray(value.events) &&
      value.events.every((entry) => typeof entry === "string")
        ? legacyEvents(
            typeof value.eventTable === "string"
              ? value.eventTable
              : "Eventos de terror",
            value.events,
          )
        : null;
  }
  return next;
}

export const campaignSchema = z.preprocess(
  normalizeLegacyRecords,
  campaignRecord,
);
export type Campaign = z.infer<typeof campaignSchema>;

export const campaignEnvelope = z.object({
  format: z.literal("ordo-campaign"),
  version: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]),
  campaign: z.unknown(),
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
    items: [],
    rolls: [],
    combats: [],
    locations: [],
    maps: [],
    board: { nodes: [], edges: [] },
    meters: [],
    eventTables: [],
    timeline: [],
    revelations: [],
    notes: [],
    activity: [],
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

export function parseCampaign(
  file: string,
  upgradeLegacy = (entry: unknown) => campaignSchema.parse(entry),
): Campaign {
  const envelope = campaignEnvelope.parse(JSON.parse(file));
  return envelope.version < 5
    ? upgradeLegacy(envelope.campaign)
    : campaignSchema.parse(envelope.campaign);
}

export function serializeCampaign(campaign: Campaign): string {
  return JSON.stringify(
    { format: "ordo-campaign", version: 5, campaign },
    null,
    2,
  );
}
