import { z } from "zod";
import { documentSchema } from "./evidence";
import { randomIndex } from "./dice";
import { asset, count, id, name, text } from "./sheets";

export const periods = ["Manhã", "Tarde", "Noite", "Madrugada"] as const;
const period = count.max(periods.length - 1);
const identifiers = z.array(id).default([]);
const savedText = text.default("");
export const sceneStatuses = {
  pending: "Pendente",
  active: "Em andamento",
  completed: "Concluída",
  skipped: "Ignorada",
} as const;
export const sceneSchema = z.object({
  id,
  title: name,
  master: savedText,
  readAloud: savedText,
  image: asset.nullable().default(null),
  soundtrack: documentSchema
    .refine(
      (file) => file.mime.startsWith("audio/"),
      "Escolha uma faixa de áudio.",
    )
    .nullable()
    .default(null),
  status: z
    .enum(["pending", "active", "completed", "skipped"])
    .default("pending"),
  npcIds: identifiers,
  evidenceIds: identifiers,
  tests: z
    .array(
      z.object({
        id,
        name,
        difficulty: count.nullable().default(null),
        success: savedText,
        failure: savedText,
      }),
    )
    .default([]),
});
export const sessionSchema = z
  .object({
    id,
    number: count.min(1),
    title: name,
    date: z.iso.date().nullable().default(null),
    summary: savedText,
    introduction: savedText,
    objectives: z.array(text).default([]),
    scenes: z.array(sceneSchema).default([]),
    npcIds: identifiers,
    locationIds: identifiers,
    evidenceIds: identifiers,
    scheduledEvents: savedText,
    plannedCombats: savedText,
    masterNotes: savedText,
    recap: savedText,
  })
  .refine(
    (session) =>
      distinctIds(session.scenes) &&
      session.scenes.every((scene) => distinctIds(scene.tests)),
    "IDs repetidos nas cenas ou testes.",
  );
export type Session = z.infer<typeof sessionSchema>;
export type Scene = z.infer<typeof sceneSchema>;
export const orderedSessions = (sessions: Session[]) =>
  [...sessions].sort((a, b) => a.number - b.number);

const meterValue = z.number().int().min(-10_000).max(10_000);
const stage = z.object({ name, at: meterValue, consequence: savedText });
export const meterSchema = z
  .object({
    id,
    name,
    description: savedText,
    min: meterValue,
    max: meterValue,
    initial: meterValue,
    value: meterValue,
    color: text.regex(/^#[0-9a-fA-F]{6}$/).default("#d46c77"),
    visibility: z.enum(["private", "public"]).default("private"),
    stages: z.array(stage).max(100),
    history: z.array(z.object({ value: meterValue, at: text })).default([]),
  })
  .refine(
    (meter) =>
      meter.max >= meter.min &&
      within(meter.value, meter.min, meter.max) &&
      within(meter.initial, meter.min, meter.max) &&
      meter.stages.every((stage) => within(stage.at, meter.min, meter.max)) &&
      new Set(meter.stages.map((stage) => stage.at)).size ===
        meter.stages.length,
    "Confira os limites do medidor e use um único estágio por valor.",
  );
export type Meter = z.infer<typeof meterSchema>;
function within(value: number, min: number, max: number) {
  return value >= min && value <= max;
}

export function meterStage(meter: Meter) {
  return meter.stages
    .filter((stage) => stage.at <= meter.value)
    .sort((a, b) => b.at - a.at)[0];
}
export function setMeterValue(meter: Meter, value: number): Meter {
  const next = Math.min(meter.max, Math.max(meter.min, value));
  if (meter.value === next) return meter;
  return {
    ...meter,
    value: next,
    history: [...meter.history, { value: next, at: new Date().toISOString() }],
  };
}
export const changeMeter = (meter: Meter, delta: number) =>
  setMeterValue(meter, meter.value + delta);

export const timelineStatuses = {
  planned: "Programado",
  completed: "Concluído",
  cancelled: "Cancelado",
} as const;
export const timelineSchema = z.object({
  id,
  day: count.min(1),
  title: name,
  period: period.nullable().default(null),
  description: savedText,
  status: z.enum(["planned", "completed", "cancelled"]).default("planned"),
  sessionId: id.nullable().default(null),
  postponements: z
    .array(
      z.object({
        fromDay: count.min(1),
        fromPeriod: period.nullable(),
        at: text,
      }),
    )
    .default([]),
});
export type TimelineEntry = z.infer<typeof timelineSchema>;
export function orderedTimeline(timeline: TimelineEntry[]) {
  return [...timeline].sort(
    (a, b) => a.day - b.day || (a.period ?? -1) - (b.period ?? -1),
  );
}
export function nextTimeline(
  timeline: TimelineEntry[],
  day: number,
  period: number,
) {
  return orderedTimeline(timeline).filter(
    (item) =>
      item.status === "planned" &&
      (item.day > day ||
        (item.day === day && (item.period === null || item.period >= period))),
  );
}
export function reschedule(
  entry: TimelineEntry,
  day: number,
  period: TimelineEntry["period"],
): TimelineEntry {
  if (day === entry.day && period === entry.period) return entry;
  return {
    ...entry,
    day,
    period,
    postponements: [
      ...entry.postponements,
      {
        fromDay: entry.day,
        fromPeriod: entry.period,
        at: new Date().toISOString(),
      },
    ],
  };
}
export function postpone(
  entry: TimelineEntry,
  day: number,
  period: TimelineEntry["period"],
): TimelineEntry {
  if (
    entry.status !== "planned" ||
    day < entry.day ||
    (day === entry.day && (period ?? -1) <= (entry.period ?? -1))
  ) {
    throw new Error(
      "Escolha um dia ou período posterior ao agendamento atual.",
    );
  }
  return reschedule(entry, day, period);
}

const activation = z
  .object({
    minDay: count.min(1).nullable().default(null),
    maxDay: count.min(1).nullable().default(null),
    period: period.nullable().default(null),
    meterId: id.nullable().default(null),
    meterMin: meterValue.nullable().default(null),
  })
  .refine(
    (value) =>
      (value.minDay === null ||
        value.maxDay === null ||
        value.maxDay >= value.minDay) &&
      (value.meterId === null) === (value.meterMin === null),
    "Configure a faixa de dias e o medidor com valor mínimo.",
  );
export const terrorEventSchema = z.object({
  id,
  title: name,
  text: text.refine((value) => value.trim().length > 0, "Informe a descrição."),
  consequence: savedText,
  test: savedText,
  difficulty: count.nullable().default(null),
  weight: count.min(1).max(10_000).default(1),
  from: count.min(1).max(100).nullable().default(null),
  to: count.min(1).max(100).nullable().default(null),
  activation: activation.prefault({}),
  triggerNotes: savedText,
});
export type TerrorEvent = z.infer<typeof terrorEventSchema>;
const eventResult = z.object({
  id,
  eventId: id,
  sessionId: id.nullable(),
  at: z.iso.datetime(),
  day: count.min(1),
  period,
  manual: z.boolean(),
  face: count.min(1).max(100).nullable(),
  title: name,
  text,
  consequence: text,
  test: text,
  difficulty: count.nullable(),
});
export type EventResult = z.infer<typeof eventResult>;
export const eventTableSchema = z
  .object({
    id,
    name,
    description: savedText,
    sides: count.min(2).max(100),
    mode: z.enum(["range", "weight"]),
    repetition: z.enum(["repeat", "session", "campaign"]).default("repeat"),
    entries: z.array(terrorEventSchema),
    history: z.array(eventResult).default([]),
  })
  .superRefine((table, context) => {
    if (!distinctIds(table.entries) || !distinctIds(table.history))
      context.addIssue({ code: "custom", message: "IDs repetidos na tabela." });
    if (table.mode !== "range") return;
    const sorted = [...table.entries].sort(
      (a, b) => (a.from ?? 0) - (b.from ?? 0),
    );
    let previous = 0;
    for (const event of sorted) {
      if (
        event.from === null ||
        event.to === null ||
        event.from <= previous ||
        event.to < event.from ||
        event.to > table.sides
      ) {
        context.addIssue({
          code: "custom",
          message: "Os intervalos devem caber no dado e não podem se sobrepor.",
        });
        return;
      }
      previous = event.to;
    }
  });
export type EventTable = z.infer<typeof eventTableSchema>;
export type EventContext = {
  day: number;
  period: number;
  activeSession: string | null;
  meters: Meter[];
};
export const repetitionLabels = {
  repeat: "Permitir repetição",
  session: "Uma vez por sessão",
  campaign: "Uma vez por campanha",
} as const;

export function eventAvailable(
  table: EventTable,
  event: TerrorEvent,
  context: EventContext,
) {
  const { minDay, maxDay, period, meterId, meterMin } = event.activation;
  if (
    (minDay !== null && context.day < minDay) ||
    (maxDay !== null && context.day > maxDay) ||
    (period !== null && period !== context.period)
  )
    return false;
  if (
    meterId !== null &&
    meterMin !== null &&
    !context.meters.some(
      (meter) => meter.id === meterId && meter.value >= meterMin,
    )
  )
    return false;
  return (
    table.repetition === "repeat" ||
    !table.history.some(
      (entry) =>
        entry.eventId === event.id &&
        (table.repetition === "campaign" ||
          entry.sessionId === context.activeSession),
    )
  );
}
export function chooseEvent(
  table: EventTable,
  context: EventContext,
  selected?: string,
  draw = randomIndex,
) {
  const manual = selected !== undefined;
  let event = manual
    ? table.entries.find((entry) => entry.id === selected)
    : undefined;
  let face: number | null = null;
  if (!manual) {
    const eligible = table.entries.filter((entry) =>
      eventAvailable(table, entry, context),
    );
    const size = (entry: TerrorEvent) =>
      table.mode === "range" ? entry.to! - entry.from! + 1 : entry.weight;
    const total = eligible.reduce((sum, entry) => sum + size(entry), 0);
    if (!total)
      throw new Error("Nenhum evento está elegível para este momento.");
    let index = draw(total);
    for (const entry of eligible) {
      const width = size(entry);
      if (index < width) {
        event = entry;
        face = table.mode === "range" ? entry.from! + index : null;
        break;
      }
      index -= width;
    }
  }
  if (!event) throw new Error("Evento não encontrado.");
  const entry: EventResult = {
    id: crypto.randomUUID(),
    eventId: event.id,
    sessionId: context.activeSession,
    at: new Date().toISOString(),
    day: context.day,
    period: context.period,
    manual,
    face,
    title: event.title,
    text: event.text,
    consequence: event.consequence,
    test: event.test,
    difficulty: event.difficulty,
  };
  return { entry, table: { ...table, history: [entry, ...table.history] } };
}
export function legacyEvents(label: string, events: string[]): EventTable[] {
  if (!events.length) return [];
  // Long legacy tables remain uniformly weighted instead of truncating their content.
  const mode = events.length <= 100 ? "range" : "weight";
  return [
    eventTableSchema.parse({
      id: "event-table-1",
      name: label,
      description: "",
      sides: Math.max(2, Math.min(100, events.length)),
      mode,
      entries: events.map((value, index) => ({
        id: "event-" + (index + 1),
        title: "Evento " + (index + 1),
        text: value.trim() ? value : "Sem descrição.",
        from: mode === "range" ? index + 1 : null,
        to: mode === "range" ? index + 1 : null,
      })),
    }),
  ];
}

export const noteLinkKeys = [
  "sessionIds",
  "agentIds",
  "npcIds",
  "creatureIds",
  "locationIds",
  "evidenceIds",
] as const;
export const noteLinksSchema = z.object({
  sessionIds: identifiers,
  agentIds: identifiers,
  npcIds: identifiers,
  creatureIds: identifiers,
  locationIds: identifiers,
  evidenceIds: identifiers,
});
export const noteSchema = z.object({
  id,
  body: text,
  at: text,
  title: text.trim().max(120).default(""),
  updatedAt: text.nullable().default(null),
  favorite: z.boolean().default(false),
  tags: z.array(text).default([]),
  links: noteLinksSchema.prefault({}),
});
export type Note = z.infer<typeof noteSchema>;
export type NoteLinks = z.infer<typeof noteLinksSchema>;
export const noteTitle = (note: Note) =>
  note.title ||
  note.body
    .split(/\r?\n/)
    .find((line) => line.trim())
    ?.trim()
    .slice(0, 100) ||
  "Anotação sem título";
export const distinctIds = (items: { id: string }[]) =>
  new Set(items.map((item) => item.id)).size === items.length;
