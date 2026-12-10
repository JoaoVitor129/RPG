import { z } from "zod";
import {
  rollDice,
  rollEntrySchema,
  skillPool,
  type DiceMode,
  type RollEntry,
} from "./dice";
import {
  count,
  id,
  name,
  resource,
  text,
  type Agent,
  type Creature,
  type Npc,
} from "./sheets";

export const resourceKeys = ["hp", "effort", "sanity"] as const;
export const resourceLabels = {
  hp: "PV",
  effort: "PE",
  sanity: "SAN",
} as const;
export type ResourceKey = (typeof resourceKeys)[number];
const resourcesSchema = z.object({
  hp: resource.nullable(),
  effort: resource.nullable(),
  sanity: resource.nullable(),
});
const source = z.enum(["agent", "npc", "creature"]);
const timing = z.enum(["manual", "start", "end"]);
const duration = count.min(1).nullable();
const effect = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("resource"),
    resource: z.enum(resourceKeys),
    delta: z.number().int().min(-9999).max(9999),
  }),
  z.object({ kind: z.literal("condition"), name, duration }),
]);
const condition = z.object({
  id,
  name,
  duration,
  skipAtTurn: count.nullable(),
});
const ability = z.object({
  id,
  name,
  description: text,
  timing,
  enabled: z.boolean(),
  disabledWhenSolved: z.boolean(),
  effect: effect.nullable(),
});
const attack = z.object({
  id,
  name,
  description: text,
  attack: text,
  damage: text,
  test: text,
  difficulty: count.nullable(),
  disabledWhenSolved: z.boolean(),
});
const participant = z.object({
  id,
  sourceId: id,
  source,
  name,
  initiative: z.number().int().nullable(),
  initiativeExpression: text,
  initiativeMode: z.enum(["sum", "highest", "lowest"]),
  resources: resourcesSchema,
  startingResources: resourcesSchema,
  conditions: z.array(condition),
  startingConditions: z.array(text),
  defenses: z.object({
    defense: count.nullable(),
    dodge: count.nullable(),
    block: count.nullable(),
  }),
  attacks: z.array(attack),
  abilities: z.array(ability),
  enigma: text,
  solved: z.boolean(),
  resistances: z.array(
    z.object({ type: text, value: count, disabledWhenSolved: z.boolean() }),
  ),
  vulnerabilities: z.array(text),
  immunities: z.array(text),
  phase: text,
  phases: z.array(text),
  reference: text,
});
const combatLog = z.object({
  id,
  at: z.iso.datetime(),
  message: text,
  roll: rollEntrySchema.optional(),
});
const frame = z
  .object({
    status: z.enum(["setup", "running", "ended"]),
    round: count,
    turn: count,
    activeId: id.nullable(),
    acted: z.array(id),
    participants: z.array(participant),
  })
  .superRefine((value, ctx) => {
    const ids = new Set(value.participants.map((item) => item.id));
    if (
      ids.size !== value.participants.length ||
      value.acted.some((entry) => !ids.has(entry)) ||
      new Set(value.acted).size !== value.acted.length ||
      (value.status === "running" &&
        (!value.activeId ||
          !ids.has(value.activeId) ||
          value.acted.includes(value.activeId) ||
          !value.round ||
          !value.turn)) ||
      (value.status !== "running" && value.activeId !== null)
    ) {
      ctx.addIssue({ code: "custom", message: "Estado de turno inválido." });
    }
  });
export const combatSchema = z
  .object({
    id,
    title: name,
    sessionId: id.nullable(),
    startedAt: z.iso.datetime(),
    frame,
    log: z.array(combatLog),
    undo: z
      .array(
        z.object({ kind: z.enum(["action", "turn"]), frame, logLength: count }),
      )
      .max(30),
  })
  .refine(
    (value) => value.undo.every((step) => step.logLength <= value.log.length),
    { message: "Histórico de combate inválido." },
  );

export type Combat = z.infer<typeof combatSchema>;
export type Participant = z.infer<typeof participant>;
export type CombatFrame = Combat["frame"];
export type CombatAbility = z.infer<typeof ability>;
export type CombatEffect = z.infer<typeof effect>;
type Log = Combat["log"][number];
type CombatActor = Agent | Npc | Creature;
type Clock = () => string;
const now: Clock = () => new Date().toISOString();
const uid = () => crypto.randomUUID();

export function createCombat(
  title: string,
  sessionId: string | null,
  clock: Clock = now,
): Combat {
  return {
    id: uid(),
    title: title.trim(),
    sessionId,
    startedAt: clock(),
    frame: {
      status: "setup",
      round: 0,
      turn: 0,
      activeId: null,
      acted: [],
      participants: [],
    },
    log: [],
    undo: [],
  };
}

type SnapshotSource =
  | { kind: "agent"; record: Agent }
  | { kind: "npc"; record: Npc }
  | { kind: "creature"; record: Creature };
const names = { agent: "Agente", npc: "NPC", creature: "Criatura" } as const;
export const sourceLabels = names;
const fullHealth = (hp: number | null) =>
  hp === null ? null : { current: hp, max: hp };
const conditionRecord = (
  label: string,
  duration: number | null = null,
  skipAtTurn: number | null = null,
) => ({ id: uid(), name: label, duration, skipAtTurn });
export function snapshotActor(
  entry: SnapshotSource,
  battleName = entry.record.name,
): Participant {
  const record: CombatActor = entry.record;
  const agent = entry.kind === "agent" ? entry.record : null;
  const npc = entry.kind === "npc" ? entry.record : null;
  const creature = entry.kind === "creature" ? entry.record : null;
  const resources = agent
    ? { hp: agent.hp, effort: agent.effort, sanity: agent.sanity }
    : {
        hp: fullHealth(creature?.hp ?? npc?.combat?.hp ?? null),
        effort: null,
        sanity: null,
      };
  const initiativeSkill = agent?.skills.find(
    (skill) =>
      skill.name
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase() === "iniciativa",
  );
  const score = agent
    ? agent.attributes[initiativeSkill?.attribute ?? "agi"]
    : (creature?.attributes.agi ?? npc?.combat?.attributes?.agi);
  const initiative =
    score !== undefined && score !== null
      ? skillPool(score, initiativeSkill?.bonus ?? 0)
      : { expression: "1d20", mode: "highest" as const };
  const startingConditions = agent?.conditions ?? [];
  return {
    id: uid(),
    sourceId: record.id,
    source: entry.kind,
    name: battleName,
    initiative: null,
    initiativeExpression: npc?.combat?.initiative || initiative.expression,
    initiativeMode: initiative.mode,
    resources: structuredClone(resources),
    startingResources: structuredClone(resources),
    conditions: startingConditions.map((label) => conditionRecord(label)),
    startingConditions: [...startingConditions],
    defenses: {
      defense:
        agent?.defense ?? npc?.combat?.defense ?? creature?.defense ?? null,
      dodge: agent?.dodge ?? null,
      block: agent?.block ?? null,
    },
    attacks: (creature?.actions ?? npc?.combat?.attacks ?? []).map(
      (action) => ({
        ...action,
        id: uid(),
      }),
    ),
    abilities: (creature?.passives ?? []).map((passive) => ({
      id: uid(),
      name: passive.name,
      description: passive.description,
      timing: passive.timing,
      enabled: true,
      disabledWhenSolved: passive.disabledWhenSolved,
      effect:
        passive.heal === null
          ? null
          : { kind: "resource", resource: "hp", delta: passive.heal },
    })),
    enigma: creature?.enigma ?? "",
    solved: creature?.solved ?? false,
    resistances: structuredClone(creature?.resistances ?? []),
    vulnerabilities: [...(creature?.vulnerabilities ?? [])],
    immunities: [...(creature?.immunities ?? [])],
    phases: (creature?.phases ?? "")
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean),
    phase: "",
    reference: [
      creature?.disturbing,
      creature?.special,
      npc?.combat?.actions,
      agent?.abilities,
      agent?.weapons,
    ]
      .filter(Boolean)
      .join("\n\n"),
  };
}

export const orderedParticipants = (frame: CombatFrame) =>
  [...frame.participants].sort(
    (a, b) =>
      (b.initiative ?? Number.NEGATIVE_INFINITY) -
      (a.initiative ?? Number.NEGATIVE_INFINITY),
  );
export const isEffective = (
  actor: Participant,
  value: { disabledWhenSolved: boolean },
) => !actor.solved || !value.disabledWhenSolved;

function requireOpen(combat: Combat) {
  if (combat.frame.status === "ended")
    throw new Error("Este combate já foi encerrado.");
}
function updateActor(
  frame: CombatFrame,
  id: string,
  transform: (actor: Participant) => Participant,
): CombatFrame {
  if (!frame.participants.some((actor) => actor.id === id))
    throw new Error("Participante não encontrado.");
  return {
    ...frame,
    participants: frame.participants.map((actor) =>
      actor.id === id ? transform(actor) : actor,
    ),
  };
}
function logEntry(message: string, clock: Clock, roll?: RollEntry): Log {
  return { id: uid(), at: clock(), message, ...(roll ? { roll } : {}) };
}
function commit(
  combat: Combat,
  next: CombatFrame,
  log: Log[],
  kind: "turn" | "action" = "action",
): Combat {
  requireOpen(combat);
  return {
    ...combat,
    frame: next,
    log: [...combat.log, ...log],
    undo: [
      ...combat.undo,
      { kind, frame: combat.frame, logLength: combat.log.length },
    ].slice(-30),
  };
}

export function addActors(
  combat: Combat,
  additions: Participant[],
  clock: Clock = now,
): Combat {
  if (!additions.length) return combat;
  const agents = [...combat.frame.participants, ...additions].filter(
    (item) => item.source === "agent",
  );
  if (new Set(agents.map((item) => item.sourceId)).size !== agents.length)
    throw new Error("Cada agente só pode entrar uma vez no combate.");
  const frame = {
    ...combat.frame,
    participants: [...combat.frame.participants, ...additions],
  };
  return commit(
    combat,
    frame,
    additions.map((actor) =>
      logEntry(actor.name + " entrou no combate.", clock),
    ),
  );
}
export function removeActor(
  combat: Combat,
  id: string,
  clock: Clock = now,
): Combat {
  const actor = combat.frame.participants.find((item) => item.id === id);
  if (!actor) throw new Error("Participante não encontrado.");
  if (combat.frame.activeId === id)
    throw new Error("Avance o turno antes de remover o participante ativo.");
  const frame = {
    ...combat.frame,
    participants: combat.frame.participants.filter((item) => item.id !== id),
    acted: combat.frame.acted.filter((item) => item !== id),
  };
  return commit(combat, frame, [
    logEntry(actor.name + " saiu do combate.", clock),
  ]);
}
export function setInitiative(
  combat: Combat,
  id: string,
  settings: Pick<Participant, "initiative"> &
    Partial<Pick<Participant, "initiativeExpression" | "initiativeMode">>,
  clock: Clock = now,
): Combat {
  const value = settings.initiative;
  if (value !== null && !Number.isSafeInteger(value))
    throw new Error("Informe uma iniciativa inteira.");
  if (settings.initiativeExpression)
    rollDice(
      settings.initiativeExpression,
      { mode: settings.initiativeMode },
      () => 0,
    );
  const actor = combat.frame.participants.find((item) => item.id === id);
  if (!actor) throw new Error("Participante não encontrado.");
  return editActor(
    combat,
    id,
    settings,
    `${actor.name} · iniciativa manual ${value ?? "pendente"}.`,
    clock,
  );
}
function battleRoll(
  combat: Combat,
  actor: Participant,
  expression: string,
  mode: DiceMode,
  label: string,
  secret: boolean,
  clock: Clock,
  draw?: Parameters<typeof rollDice>[2],
): RollEntry {
  return {
    ...rollDice(expression, { mode }, draw),
    id: uid(),
    expression,
    label,
    at: clock(),
    sessionId: combat.sessionId,
    actorId: actor.sourceId,
    actorName: actor.name,
    secret,
  };
}
export function rollInitiatives(
  combat: Combat,
  ids: string[],
  clock: Clock = now,
  draw?: Parameters<typeof rollDice>[2],
): Combat {
  const requested = new Set(ids);
  const log: Log[] = [];
  const participants = combat.frame.participants.map((actor) => {
    if (!requested.has(actor.id)) return actor;
    let roll: RollEntry;
    try {
      roll = battleRoll(
        combat,
        actor,
        actor.initiativeExpression,
        actor.initiativeMode,
        "Iniciativa",
        false,
        clock,
        draw,
      );
    } catch {
      throw new Error(
        `Iniciativa inválida para ${actor.name}. Edite a expressão ou informe o valor manualmente.`,
      );
    }
    log.push(
      logEntry(`${actor.name} rolou iniciativa: ${roll.total}.`, clock, roll),
    );
    return { ...actor, initiative: roll.total };
  });
  return log.length
    ? commit(combat, { ...combat.frame, participants }, log)
    : combat;
}

type ActorPatch = Partial<
  Pick<
    Participant,
    | "name"
    | "initiative"
    | "initiativeExpression"
    | "initiativeMode"
    | "resources"
    | "abilities"
    | "phase"
    | "solved"
  >
>;
export function editActor(
  combat: Combat,
  id: string,
  patch: ActorPatch,
  message: string,
  clock: Clock = now,
): Combat {
  return commit(
    combat,
    updateActor(combat.frame, id, (actor) => ({ ...actor, ...patch })),
    [logEntry(message, clock)],
  );
}
function applyEffect(
  frame: CombatFrame,
  id: string,
  effect: CombatEffect,
  countCurrentTurn = false,
) {
  let outcome = "";
  const updated = updateActor(frame, id, (actor) => {
    if (effect.kind === "condition") {
      const tag = conditionRecord(
        effect.name,
        effect.duration,
        frame.activeId === id && !countCurrentTurn ? frame.turn : null,
      );
      outcome = `recebeu ${effect.name}${effect.duration === null ? "" : " (" + effect.duration + " turno(s))"}`;
      return { ...actor, conditions: [...actor.conditions, tag] };
    }
    const key = effect.resource;
    const value = actor.resources[key];
    if (!value) {
      outcome = `${resourceLabels[key]} sem valor configurado`;
      return actor;
    }
    const current = Math.max(
      0,
      Math.min(value.max, value.current + effect.delta),
    );
    outcome = `${resourceLabels[key]} ${value.current} → ${current}`;
    return {
      ...actor,
      resources: { ...actor.resources, [key]: { ...value, current } },
    };
  });
  return { updated, outcome };
}
export function changeActor(
  combat: Combat,
  id: string,
  effect: CombatEffect,
  clock: Clock = now,
): Combat {
  const actor = combat.frame.participants.find((item) => item.id === id);
  if (!actor) throw new Error("Participante não encontrado.");
  if (effect.kind === "resource" && !actor.resources[effect.resource])
    throw new Error("Configure o recurso manualmente antes de aplicá-lo.");
  const { updated, outcome } = applyEffect(combat.frame, id, effect);
  return commit(combat, updated, [
    logEntry(actor.name + " · " + outcome + ".", clock),
  ]);
}
export function removeCondition(
  combat: Combat,
  id: string,
  conditionId: string,
  clock: Clock = now,
): Combat {
  let message = "";
  const frame = updateActor(combat.frame, id, (actor) => {
    const condition = actor.conditions.find((item) => item.id === conditionId);
    if (!condition) throw new Error("Condição não encontrada.");
    message = `${actor.name} · ${condition.name} removida.`;
    return {
      ...actor,
      conditions: actor.conditions.filter((item) => item.id !== conditionId),
    };
  });
  return commit(combat, frame, [logEntry(message, clock)]);
}
export function triggerAbility(
  combat: Combat,
  id: string,
  abilityId: string,
  targetId: string,
  clock: Clock = now,
): Combat {
  const actor = combat.frame.participants.find((item) => item.id === id);
  const ability = actor?.abilities.find((item) => item.id === abilityId);
  const target = combat.frame.participants.find((item) => item.id === targetId);
  if (
    !actor ||
    !target ||
    !ability ||
    !ability.enabled ||
    !isEffective(actor, ability)
  )
    throw new Error("Habilidade indisponível.");
  const changed = ability.effect
    ? applyEffect(combat.frame, targetId, ability.effect)
    : null;
  return commit(combat, changed?.updated ?? combat.frame, [
    logEntry(
      `${actor.name} ativou ${ability.name}${changed ? " em " + target.name + " · " + changed.outcome : ""}.`,
      clock,
    ),
  ]);
}
function automate(
  frame: CombatFrame,
  id: string,
  timing: "start" | "end",
  clock: Clock,
) {
  const actor = frame.participants.find((item) => item.id === id)!;
  const log: Log[] = [];
  let next = frame;
  for (const ability of actor.abilities) {
    if (
      !ability.enabled ||
      ability.timing !== timing ||
      !isEffective(actor, ability)
    )
      continue;
    const current = next.participants.find((item) => item.id === id)!;
    if (current.resources.hp?.current === 0) break;
    const change =
      ability.effect &&
      applyEffect(next, id, ability.effect, timing === "start");
    if (change) next = change.updated;
    log.push(
      logEntry(
        `${actor.name} · ${ability.name}${change ? " · " + change.outcome : " · " + ability.description}`,
        clock,
      ),
    );
  }
  return { next, log };
}
function tickConditions(frame: CombatFrame, id: string, clock: Clock) {
  const expired: Log[] = [];
  const next = updateActor(frame, id, (actor) => ({
    ...actor,
    conditions: actor.conditions.flatMap((condition) => {
      if (condition.duration === null || condition.skipAtTurn === frame.turn)
        return [condition];
      if (condition.duration > 1)
        return [{ ...condition, duration: condition.duration - 1 }];
      expired.push(
        logEntry(`${actor.name} · ${condition.name} expirou.`, clock),
      );
      return [];
    }),
  }));
  return { next, expired };
}
export function startCombat(combat: Combat, clock: Clock = now): Combat {
  const first = orderedParticipants(combat.frame)[0];
  if (combat.frame.status !== "setup" || !first)
    throw new Error("Adicione participantes antes de iniciar os turnos.");
  const frame: CombatFrame = {
    ...combat.frame,
    status: "running",
    round: 1,
    turn: 1,
    activeId: first.id,
    acted: [],
  };
  const { next, log } = automate(frame, first.id, "start", clock);
  return commit(
    combat,
    next,
    [logEntry("Rodada 1 · turno de " + first.name + ".", clock), ...log],
    "turn",
  );
}
export function nextTurn(combat: Combat, clock: Clock = now): Combat {
  const active = combat.frame.activeId;
  if (combat.frame.status !== "running" || !active)
    throw new Error("O combate ainda não começou.");
  const end = automate(combat.frame, active, "end", clock);
  const conditions = tickConditions(end.next, active, clock);
  const ordered = orderedParticipants(conditions.next);
  const acted = [...conditions.next.acted, active];
  const pending = ordered.find((item) => !acted.includes(item.id));
  const actor = pending ?? ordered[0];
  const round = conditions.next.round + (pending ? 0 : 1);
  const frame = {
    ...conditions.next,
    round,
    turn: conditions.next.turn + 1,
    activeId: actor.id,
    acted: pending ? acted : [],
  };
  const begin = automate(frame, actor.id, "start", clock);
  return commit(
    combat,
    begin.next,
    [
      ...end.log,
      ...conditions.expired,
      logEntry(`Rodada ${round} · turno de ${actor.name}.`, clock),
      ...begin.log,
    ],
    "turn",
  );
}
export function undoCombat(combat: Combat, previousTurn = false): Combat {
  requireOpen(combat);
  let index = combat.undo.length - 1;
  if (previousTurn) {
    while (index >= 0 && combat.undo[index].kind !== "turn") index--;
  }
  const entry = combat.undo[index];
  if (!entry) throw new Error("Nenhuma ação disponível para desfazer.");
  return {
    ...combat,
    frame: entry.frame,
    log: combat.log.slice(0, entry.logLength),
    undo: combat.undo.slice(0, index),
  };
}
export function recordCombat(
  combat: Combat,
  message: string,
  clock: Clock = now,
): Combat {
  const value = message.trim();
  if (!value) throw new Error("Informe o acontecimento.");
  return commit(combat, combat.frame, [logEntry(value, clock)]);
}
export function rollCombat(
  combat: Combat,
  id: string,
  expression: string,
  mode: DiceMode,
  label: string,
  secret = false,
  clock: Clock = now,
): Combat {
  const actor = combat.frame.participants.find((item) => item.id === id);
  if (!actor) throw new Error("Participante não encontrado.");
  const roll = battleRoll(
    combat,
    actor,
    expression,
    mode,
    label,
    secret,
    clock,
  );
  return commit(combat, combat.frame, [
    logEntry(`${actor.name} · ${label}: ${roll.total}.`, clock, roll),
  ]);
}
export function endCombat(combat: Combat, clock: Clock = now): Combat {
  requireOpen(combat);
  return {
    ...combat,
    frame: { ...combat.frame, status: "ended", activeId: null },
    log: [...combat.log, logEntry("Combate encerrado.", clock)],
    undo: [],
  };
}

export function carryResources(agent: Agent, actor: Participant): Agent {
  const resources = { ...agent };
  for (const key of resourceKeys) {
    const after = actor.resources[key],
      before = actor.startingResources[key],
      current = agent[key];
    if (!after) continue;
    if (before && current) {
      resources[key] = {
        ...current,
        current: Math.max(
          0,
          Math.min(
            current.max,
            current.current + after.current - before.current,
          ),
        ),
      };
    } else if (!before && !current) {
      resources[key] = { ...after };
    }
  }
  const next = actor.conditions
    .filter((item) => item.duration === null)
    .map((item) => item.name);
  resources.conditions = [
    ...new Set([
      ...agent.conditions.filter(
        (label) =>
          !actor.startingConditions.includes(label) || next.includes(label),
      ),
      ...next.filter((label) => !actor.startingConditions.includes(label)),
    ]),
  ];
  return resources;
}
