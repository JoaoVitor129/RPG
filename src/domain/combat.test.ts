import { describe, expect, it } from "vitest";
import {
  addActors,
  carryResources,
  changeActor,
  combatSchema,
  createCombat,
  editActor,
  endCombat,
  nextTurn,
  orderedParticipants,
  removeActor,
  rollInitiatives,
  setInitiative,
  snapshotActor,
  startCombat,
  undoCombat,
  type Combat,
} from "./combat";
import { resetProgress } from "./reset";
import { noteSchema } from "./narrative";
import { harvest } from "../seeds/harvest";
import { initiativeSlide } from "../features/presentation/channel";

const clock = () => "2026-12-10T10:00:00.000Z";
function setUp() {
  const sourceAgent = {
    ...harvest.agents[0],
    hp: { current: 18, max: 20 },
    conditions: ["Marcado"],
  };
  const agent = snapshotActor({ kind: "agent", record: sourceAgent });
  const ceifador = snapshotActor({
    kind: "creature",
    record: harvest.creatures[0],
  });
  let combat = addActors(
    createCombat("Pomar", "sessao-1", clock),
    [agent, ceifador],
    clock,
  );
  combat = setInitiative(combat, agent.id, { initiative: 12 }, clock);
  combat = setInitiative(combat, ceifador.id, { initiative: 18 }, clock);
  const actor = (fight: Combat, id = ceifador.id) =>
    fight.frame.participants.find((item) => item.id === id)!;
  return { combat, actor, sourceAgent, agent, ceifador };
}

describe("combate", () => {
  it("rola iniciativa e mantém ordem estável para empates", () => {
    const agent = snapshotActor({
      kind: "agent",
      record: {
        ...harvest.agents[0],
        attributes: { ...harvest.agents[0].attributes, agi: 2 },
      },
    });
    const npc = snapshotActor({ kind: "npc", record: harvest.npcs[0] });
    const combat = addActors(
      createCombat("Entrada", null, clock),
      [agent, npc],
      clock,
    );
    const values = [4, 10, 10];
    const rolled = rollInitiatives(combat, [agent.id, npc.id], clock, () =>
      values.shift()!,
    );
    expect(
      orderedParticipants(rolled.frame).map((item) => [
        item.id,
        item.initiative,
      ]),
    ).toEqual([
      [agent.id, 11],
      [npc.id, 11],
    ]);
    expect(rolled.log.at(-1)?.roll?.sessionId).toBeNull();
  });

  it("avança turnos e rodadas mesmo se a iniciativa mudar durante a rodada", () => {
    const { combat, agent, ceifador } = setUp();
    const first = startCombat(combat, clock);
    const edited = setInitiative(first, agent.id, { initiative: 25 }, clock);
    const second = nextTurn(edited, clock);
    expect(second.frame.activeId).toBe(agent.id);
    expect(second.frame.round).toBe(1);
    const third = nextTurn(second, clock);
    expect(third.frame.activeId).toBe(agent.id);
    expect(third.frame.round).toBe(2);
    expect(third.frame.acted).toEqual([]);
    expect(ceifador.initiative).toBeNull();
  });

  it("aplica regeneração no início, inibe a habilidade pelo Enigma e desfaz sem mexer no cadastro", () => {
    const { combat, actor, ceifador } = setUp();
    const started = startCombat(combat, clock);
    const hurt = changeActor(
      started,
      ceifador.id,
      { kind: "resource", resource: "hp", delta: -40 },
      clock,
    );
    const agentTurn = nextTurn(hurt, clock);
    const regenerated = nextTurn(agentTurn, clock);
    expect(actor(regenerated).resources.hp?.current).toBe(125);
    const solved = editActor(
      regenerated,
      ceifador.id,
      { solved: true },
      "Resolvido",
      clock,
    );
    expect(actor(solved).resources.hp?.current).toBe(125);
    const next = nextTurn(nextTurn(solved, clock), clock);
    expect(actor(next).resources.hp?.current).toBe(125);
    expect(undoCombat(regenerated, true).frame).toEqual(agentTurn.frame);
    expect(undoCombat(solved).frame).toEqual(regenerated.frame);
    expect(harvest.creatures[0]).toMatchObject({ hp: 150, solved: false });
    expect(combatSchema.parse(next)).toEqual(next);
  });

  it("automatiza o fim do turno e expira condições ao completar a duração", () => {
    const { combat, agent, ceifador, actor } = setUp();
    const abilities = [
      ...ceifador.abilities,
      {
        id: "fim",
        name: "Preço do pacto",
        description: "",
        timing: "end" as const,
        enabled: true,
        disabledWhenSolved: false,
        effect: {
          kind: "resource" as const,
          resource: "hp" as const,
          delta: -3,
        },
      },
    ];
    let fight = editActor(
      combat,
      ceifador.id,
      { abilities },
      "Configurado",
      clock,
    );
    fight = startCombat(fight, clock);
    fight = changeActor(
      fight,
      agent.id,
      { kind: "condition", name: "Abalado", duration: 1 },
      clock,
    );
    fight = nextTurn(fight, clock);
    expect(actor(fight).resources.hp?.current).toBe(147);
    expect(
      actor(fight, agent.id).conditions.some((item) => item.name === "Abalado"),
    ).toBe(true);
    fight = nextTurn(fight, clock);
    expect(actor(fight, agent.id).conditions.map((item) => item.name)).toEqual([
      "Marcado",
    ]);
    expect(
      fight.log.some((item) => item.message.includes("Abalado expirou")),
    ).toBe(true);
  });

  it("restaura o checkpoint de turno e descarta as ações posteriores com seus logs", () => {
    const { combat, agent, ceifador } = setUp();
    const first = startCombat(combat, clock);
    const second = nextTurn(first, clock);
    const damaged = changeActor(
      second,
      agent.id,
      { kind: "resource", resource: "hp", delta: -8 },
      clock,
    );
    const back = undoCombat(damaged, true);
    expect(back.frame.activeId).toBe(ceifador.id);
    expect(back.frame).toEqual(first.frame);
    expect(back.log).toEqual(first.log);
    expect(() => removeActor(back, ceifador.id, clock)).toThrow();
  });

  it("transporta somente o saldo dos recursos do agente e apresenta iniciativa sem dados ocultos", () => {
    const { combat, agent, actor, sourceAgent } = setUp();
    const first = startCombat(combat, clock);
    const hit = changeActor(
      first,
      agent.id,
      { kind: "resource", resource: "hp", delta: -6 },
      clock,
    );
    const agentEditedOutside = { ...sourceAgent, hp: { current: 16, max: 20 } };
    expect(carryResources(agentEditedOutside, actor(hit, agent.id)).hp).toEqual(
      { current: 10, max: 20 },
    );
    expect(endCombat(hit, clock).frame.status).toBe("ended");
    const slide = initiativeSlide(harvest.id, hit);
    expect(slide).toMatchObject({
      kind: "initiative",
      round: 1,
      participants: [
        { name: "Ceifador da Colheita", value: 18, active: true },
        { name: "Agente 1", value: 12, active: false },
      ],
    });
    expect(JSON.stringify(slide)).not.toMatch(
      /recursos|resistances|hp|enigma/i,
    );
  });
});

it("reseta o progresso mantendo cadastros, vínculos e anotações", () => {
  const { combat, sourceAgent } = setUp();
  const player = { ...sourceAgent, hp: { current: 4, max: 20 } };
  const record = {
    ...harvest.evidence[0],
    revealed: true,
    discovered: true,
    secret: "Preservado",
  };
  const note = noteSchema.parse({
    id: "preparo",
    at: clock(),
    body: "Plano do mestre",
  });
  const input = {
    ...harvest,
    day: 4,
    period: 2,
    activeSession: harvest.sessions[2].id,
    agents: [player],
    evidence: [record],
    notes: [note],
    combats: [combat],
  };
  const reset = { ...input, ...resetProgress(input) };
  expect(reset).toMatchObject({
    day: 1,
    period: 0,
    activeSession: harvest.sessions[0].id,
    combats: [],
    notes: [note],
  });
  expect(reset.agents[0]).toMatchObject({
    hp: { current: 20, max: 20 },
    conditions: [],
    name: player.name,
  });
  expect(reset.evidence[0]).toMatchObject({
    revealed: false,
    discovered: false,
    secret: "Preservado",
  });
  expect(reset.items).toBe(input.items);
});
