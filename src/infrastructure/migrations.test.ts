import "fake-indexeddb/auto";
import Dexie from "dexie";
import { expect, it } from "vitest";
import { serializeCampaign, makeId, parseCampaign } from "../domain/campaign";
import { harvest } from "../seeds/harvest";
import { IndexedCampaignRepository, OrdoDatabase } from "./database";
import { upgradeLegacyCampaign } from "./migrations";

it("migra coordenadas, visibilidade de locais e pistas do IndexedDB da Fase 4", async () => {
  const name = "ordo-phase-four-" + makeId();
  const previous = new Dexie(name);
  previous
    .version(4)
    .stores({
      campaigns: "id, status, createdAt",
      metadata: "key",
      publicMedia: "id",
    });
  const { maps, board, ...campaign } = harvest;
  const oldLocations = maps[0].markers.map((item) => ({
    id: item.locationId,
    name: item.label,
    x: item.x,
    y: item.y,
    hidden: item.hidden,
  }));
  expect(board.nodes).toHaveLength(16);
  await previous
    .table("campaigns")
    .add({
      ...campaign,
      locations: oldLocations,
      evidence: harvest.evidence.map((item, index) =>
        index === 0 ? { ...item, revealed: true, discovered: true } : item,
      ),
    });
  await previous.table("metadata").add({ key: "harvest-v1" });
  previous.close();
  const db = new OrdoDatabase(name);
  try {
    const repo = new IndexedCampaignRepository(db);
    await repo.initialize();
    const [migrated] = await repo.list();
    expect(migrated.maps[0].markers).toHaveLength(12);
    expect(
      migrated.maps[0].markers.find((item) => item.locationId === "local-11")
        ?.hidden,
    ).toBe(true);
    expect(migrated.board.edges).toHaveLength(18);
    expect(migrated.evidence[0].revealed).toBe(true);
  } finally {
    await db.delete();
  }
});

it("migra sessões, o d12, cronograma e anotações do IndexedDB da Fase 3", async () => {
  const name = "ordo-phase-three-" + makeId();
  const previous = new Dexie(name);
  previous.version(3).stores({
    campaigns: "id, status, createdAt",
    metadata: "key",
    publicMedia: "id",
  });
  const { eventTables, ...campaign } = harvest;
  const oldNote = {
    id: "antiga",
    body: "Plano guardado",
    at: "2026-12-10T12:00:00.000Z",
  };
  await previous.table("campaigns").add({
    ...campaign,
    events: eventTables[0].entries.map((item) => item.text),
    eventTable: eventTables[0].name,
    sessions: harvest.sessions.map(({ id, title, summary, objectives }) => ({
      id,
      title,
      summary,
      objectives,
    })),
    timeline: harvest.timeline.map(({ day, title }) => ({ day, title })),
    notes: [oldNote],
    meters: harvest.meters.map(({ id, name, stages }) => ({
      id,
      name,
      value: 1,
      history: [{ at: oldNote.at, value: 1 }],
      stages: stages.map(({ name, consequence }) => ({ name, consequence })),
    })),
  });
  await previous.table("metadata").add({ key: "harvest-v1" });
  previous.close();
  const db = new OrdoDatabase(name);
  try {
    const repo = new IndexedCampaignRepository(db);
    await repo.initialize();
    const [migrated] = await repo.list();
    expect(migrated.activeSession).toBe(harvest.activeSession);
    expect(migrated.sessions[0]).toMatchObject({ number: 1, scenes: [] });
    expect(migrated.timeline[0]).toMatchObject({
      id: "timeline-1",
      status: "planned",
    });
    expect(migrated.eventTables[0].entries).toHaveLength(12);
    expect(migrated.meters[0]).toMatchObject({
      min: 0,
      max: 5,
      value: 1,
      initial: 0,
      history: [{ value: 1 }],
    });
    expect(migrated.notes[0]).toMatchObject({
      ...oldNote,
      favorite: false,
      tags: [],
    });
  } finally {
    await db.delete();
  }
});

function legacyRecord() {
  return {
    ...harvest,
    agents: [
      {
        id: "agente-1",
        name: "Agente editado",
        nex: 28,
        hp: { current: 6, max: 12 },
        effort: null,
        sanity: null,
      },
    ],
    creatures: harvest.creatures.map(
      ({ id, name, vd, hp, defense, elements, description, details }) => ({
        id,
        name,
        vd,
        hp,
        defense,
        elements,
        description,
        details,
      }),
    ),
    notes: [
      {
        id: "nota-antiga",
        body: "Pista da Fase 1",
        at: "2026-12-10T12:00:00.000Z",
      },
    ],
    items: undefined,
    rolls: undefined,
  };
}

it("migra o IndexedDB em uso e preserva alterações feitas na Fase 1", async () => {
  const databaseName = "ordo-migration-" + makeId();
  const old = new Dexie(databaseName);
  old
    .version(1)
    .stores({ campaigns: "id, status, createdAt", metadata: "key" });
  const {
    items: legacyItems,
    rolls: legacyRolls,
    ...previous
  } = legacyRecord();
  expect(legacyItems).toBeUndefined();
  expect(legacyRolls).toBeUndefined();
  await old.table("campaigns").add(previous);
  await old.table("metadata").add({ key: "harvest-v1" });
  old.close();
  const db = new OrdoDatabase(databaseName);
  const repository = new IndexedCampaignRepository(db);
  try {
    await repository.initialize();
    const [campaign] = await repository.list();
    expect(campaign.agents[0]).toMatchObject({
      name: "Agente editado",
      nex: 28,
      hp: { current: 6, max: 12 },
      skills: [],
    });
    expect(campaign.notes[0].body).toBe("Pista da Fase 1");
    expect(campaign.creatures[0].passives).toHaveLength(3);
    expect(campaign.items).toEqual([]);
    expect(campaign.rolls).toEqual([]);
    expect(await db.campaigns.count()).toBe(1);
  } finally {
    await db.delete();
  }
});

it("restaura JSON antigo com a ficha revisada e transporta o inventário em JSON novo", () => {
  const old = JSON.stringify({
    format: "ordo-campaign",
    version: 1,
    campaign: legacyRecord(),
  });
  const campaign = parseCampaign(old, upgradeLegacyCampaign);
  expect(campaign.creatures[0].actions[0].name).toBe("Ceifar");
  const item = {
    id: "um",
    name: "Chave",
    category: "Objeto" as const,
    description: "",
    quantity: 1,
    ownerId: "agente-1",
    image: null,
    spaces: null,
    equipped: false,
    notes: "",
  };
  expect(
    parseCampaign(
      serializeCampaign({ ...campaign, items: [item] }),
      upgradeLegacyCampaign,
    ).items,
  ).toEqual([item]);
});

it("migra o banco da Fase 2 sem perder a visibilidade já definida da evidência", async () => {
  const name = "ordo-phase-two-" + makeId();
  const previous = new Dexie(name);
  previous
    .version(2)
    .stores({ campaigns: "id, status, createdAt", metadata: "key" });
  const records = harvest.evidence.map(
    ({ id, title, type, publicText, secret }) => ({
      id,
      title,
      type,
      publicText,
      secret,
      revealed: id === "cartazes",
    }),
  );
  const { combats, ...campaign } = harvest;
  expect(combats).toEqual([]);
  await previous.table("campaigns").add({ ...campaign, evidence: records });
  await previous.table("metadata").add({ key: "harvest-v1" });
  previous.close();
  const db = new OrdoDatabase(name);
  try {
    const repository = new IndexedCampaignRepository(db);
    await repository.initialize();
    const [migrated] = await repository.list();
    expect(migrated.evidence[0]).toMatchObject({
      revealed: true,
      discovered: true,
      locationId: "local-1",
      sessionId: "sessao-1",
      shareMedia: false,
    });
    expect(migrated.combats).toEqual([]);
    expect(await db.publicMedia.count()).toBe(0);
  } finally {
    await db.delete();
  }
});
