import { expect, it } from "vitest";
import { campaignSchema } from "./campaign";
import {
  chooseEvent,
  eventAvailable,
  eventTableSchema,
  meterSchema,
  meterStage,
  nextTimeline,
  postpone,
  setMeterValue,
} from "./narrative";
import { resetProgress } from "./reset";
import { harvest } from "../seeds/harvest";

it("mantém o d12 exato de Santa Aurora e registra resultado com sessão e período", () => {
  const table = harvest.eventTables[0];
  const outcome = chooseEvent(table, harvest, undefined, () => 11);
  expect(table.sides).toBe(12);
  expect(outcome.entry).toMatchObject({
    face: 12,
    sessionId: "sessao-1",
    period: 0,
    manual: false,
    text: "Uma raiz cresce dentro da mochila de um personagem.",
  });
  expect(outcome.table.history[0]).toEqual(outcome.entry);
  expect(table.history).toEqual([]);
});

it("aplica pesos, condições e repetição sem impedir uma escolha manual", () => {
  const table = eventTableSchema.parse({
    id: "x",
    name: "Teste",
    mode: "weight",
    sides: 6,
    repetition: "session",
    entries: [
      { id: "a", title: "A", text: "Chuva", weight: 1 },
      {
        id: "b",
        title: "B",
        text: "Raízes",
        weight: 4,
        activation: { minDay: 2, meterId: "suspeita", meterMin: 1 },
      },
    ],
  });
  expect(chooseEvent(table, harvest, undefined, () => 0).entry.eventId).toBe(
    "a",
  );
  expect(eventAvailable(table, table.entries[1], harvest)).toBe(false);
  const manual = chooseEvent(table, harvest, "b");
  expect(manual.entry.manual).toBe(true);
  const later = {
    ...harvest,
    day: 2,
    meters: harvest.meters.map((meter) =>
      meter.id === "suspeita" ? setMeterValue(meter, 1) : meter,
    ),
  };
  expect(chooseEvent(table, later, undefined, () => 4).entry).toMatchObject({
    eventId: "b",
    face: null,
  });
  expect(eventAvailable(manual.table, table.entries[1], later)).toBe(false);
  expect(
    eventAvailable(manual.table, table.entries[1], {
      ...later,
      activeSession: "sessao-2",
    }),
  ).toBe(true);
});

it("rejeita intervalos sobrepostos e filtra faces inelegíveis conservando o número do dado", () => {
  const table = harvest.eventTables[0];
  expect(
    eventTableSchema.safeParse({
      ...table,
      entries: [table.entries[0], { ...table.entries[1], from: 1 }],
    }).success,
  ).toBe(false);
  const limited = {
    ...table,
    entries: table.entries.map((item, index) =>
      index === 0
        ? { ...item, activation: { ...item.activation, minDay: 2 } }
        : item,
    ),
  };
  expect(chooseEvent(limited, harvest, undefined, () => 0).entry.face).toBe(2);
});

it("lida com mínimo negativo, estágios descontínuos e reset configurável", () => {
  const meter = meterSchema.parse({
    id: "clima",
    name: "Clima",
    min: -3,
    max: 8,
    initial: -2,
    value: 1,
    stages: [
      { at: 0, name: "Bruma" },
      { at: 5, name: "Tempestade" },
    ],
  });
  expect(meterStage(meter)?.name).toBe("Bruma");
  const changed = setMeterValue(meter, 100);
  expect(changed.value).toBe(8);
  expect(meterStage(changed)?.name).toBe("Tempestade");
  expect(changed.history.map((item) => item.value)).toEqual([8]);
  expect(setMeterValue(changed, 9)).toBe(changed);
  expect(
    resetProgress({ ...harvest, meters: [changed] }).meters?.[0],
  ).toMatchObject({ value: -2, history: [] });
});

it("ordena o cronograma, exclui cancelados de próximos e mantém o adiamento", () => {
  const item = { ...harvest.timeline[1], period: 1 };
  const after = postpone(item, 4, 2);
  expect(after).toMatchObject({
    day: 4,
    period: 2,
    postponements: [{ fromDay: 2, fromPeriod: 1 }],
  });
  expect(() => postpone(item, 2, 0)).toThrow();
  expect(nextTimeline([{ ...after, status: "cancelled" }, item], 2, 2)).toEqual(
    [],
  );
});

it("normaliza registros e vínculos das versões anteriores e rejeita eventos antigos inválidos", () => {
  const { eventTables, ...baseline } = harvest;
  const legacy = {
    ...baseline,
    events: eventTables[0].entries.map((entry) => entry.text),
    eventTable: eventTables[0].name,
    sessions: harvest.sessions.map(({ id, title, summary, objectives }) => ({
      id,
      title,
      summary,
      objectives,
    })),
    timeline: harvest.timeline.map(({ day, title }) => ({ day, title })),
    notes: [
      {
        id: "note-legacy",
        body: "Plano antigo",
        at: "2026-12-10T12:00:00.000Z",
      },
    ],
  };
  expect(campaignSchema.parse(legacy)).toMatchObject({
    sessions: [
      { number: 1, scenes: [] },
      { number: 2 },
      { number: 3 },
      { number: 4 },
      { number: 5 },
    ],
    notes: [
      { id: "note-legacy", body: "Plano antigo", favorite: false, tags: [] },
    ],
    timeline: harvest.timeline,
  });
  expect(campaignSchema.safeParse({ ...legacy, events: [42] }).success).toBe(
    false,
  );
});
