import { z } from "zod";

export const text = z.string();
export const count = z.number().int().nonnegative();
export const name = text.trim().min(1).max(120);
export const id = text.min(1);
export const asset = text
  .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/)
  .max(8_000_000);
export const resource = z
  .object({ current: count, max: count })
  .refine((value) => value.current <= value.max);
export const attributes = {
  agi: "Agilidade",
  for: "Força",
  int: "Intelecto",
  pre: "Presença",
  vig: "Vigor",
} as const;
export const attributeSchema = z.enum(["agi", "for", "int", "pre", "vig"]);
export type Attribute = z.infer<typeof attributeSchema>;
const score = count.max(99).nullable().default(null);
const attributeScores = z.object({
  agi: score,
  for: score,
  int: score,
  pre: score,
  vig: score,
});
export const blankAttributes = () => attributeScores.parse({});
const optionalCount = count.nullable().default(null);
const portrait = asset.nullable().default(null);
const stringList = z.array(text).default([]);
const savedText = text.default("");

export const skillSchema = z.object({
  id,
  name,
  attribute: attributeSchema,
  bonus: z.number().int().min(-9999).max(9999),
});
export type Skill = z.infer<typeof skillSchema>;

export const agentSchema = z
  .object({
    id,
    name,
    nex: count.max(100),
    hp: resource.nullable(),
    effort: resource.nullable(),
    sanity: resource.nullable(),
    portrait,
    age: optionalCount,
    origin: savedText,
    className: savedText,
    path: savedText,
    rank: savedText,
    background: savedText,
    personality: savedText,
    goals: savedText,
    attributes: attributeScores.prefault({}),
    defense: optionalCount,
    dodge: optionalCount,
    block: optionalCount,
    movement: z.number().nonnegative().nullable().default(null),
    effortLimit: optionalCount,
    skills: z.array(skillSchema).default([]),
    powers: savedText,
    abilities: savedText,
    rituals: savedText,
    weapons: savedText,
    protections: savedText,
    equipment: savedText,
    conditions: stringList,
    affinity: savedText,
    notes: savedText,
  })
  .refine(
    (agent) =>
      new Set(agent.skills.map((skill) => skill.id)).size ===
      agent.skills.length,
    { message: "IDs de perícia repetidos." },
  );
export type Agent = z.infer<typeof agentSchema>;

const creatureAction = z.object({
  name,
  description: text,
  attack: savedText,
  damage: savedText,
  test: savedText,
  difficulty: optionalCount,
  disabledWhenSolved: z.boolean().default(false),
});
export const npcCombat = z.object({
  hp: optionalCount,
  defense: optionalCount,
  initiative: savedText,
  actions: savedText,
  attributes: attributeScores.prefault({}),
  movement: z.number().nonnegative().nullable().default(null),
  attacks: z.array(creatureAction).default([]),
});
export const npcSchema = z.object({
  id,
  name,
  role: text,
  age: count.nullable(),
  secret: text,
  portrait,
  locationId: id.nullable().default(null),
  personality: savedText,
  appearance: savedText,
  motivation: savedText,
  history: savedText,
  publicText: savedText,
  paranormal: savedText,
  clues: savedText,
  relationships: savedText,
  dialogue: savedText,
  status: z
    .enum(["Ativo", "Aliado", "Desaparecido", "Hostil", "Falecido"])
    .default("Ativo"),
  trust: count.max(5).default(0),
  hostility: count.max(5).default(0),
  sessionIds: stringList,
  evidenceIds: stringList,
  npcIds: stringList,
  combat: npcCombat.nullable().default(null),
});
export type Npc = z.infer<typeof npcSchema>;
export const npcStatuses = npcSchema.shape.status.unwrap().options;

const passive = z.object({
  name,
  description: text,
  timing: z.enum(["manual", "start", "end"]).default("manual"),
  heal: optionalCount,
  disabledWhenSolved: z.boolean().default(false),
});
const resistance = z.object({
  type: name,
  value: count,
  disabledWhenSolved: z.boolean().default(false),
});
export const creatureSchema = z.object({
  id,
  name,
  vd: count.nullable(),
  hp: count.nullable(),
  defense: count.nullable(),
  elements: z.array(text),
  description: text,
  details: savedText,
  portrait,
  homebrew: z.boolean().default(true),
  narrative: z.boolean().default(false),
  movement: z.number().nonnegative().nullable().default(null),
  attributes: attributeScores.prefault({}),
  skills: savedText,
  resistances: z.array(resistance).default([]),
  vulnerabilities: stringList,
  immunities: stringList,
  disturbing: savedText,
  actions: z.array(creatureAction).default([]),
  passives: z.array(passive).default([]),
  special: savedText,
  enigma: savedText,
  solved: z.boolean().default(false),
  behavior: savedText,
  manifestation: savedText,
  strategy: savedText,
  phases: savedText,
});
export type Creature = z.infer<typeof creatureSchema>;

export function effectiveCreature(creature: Creature) {
  const isActive = (effect: { disabledWhenSolved: boolean }) =>
    !creature.solved || !effect.disabledWhenSolved;
  return {
    actions: creature.actions.filter(isActive),
    passives: creature.passives.filter(isActive),
    resistances: creature.resistances.filter(isActive),
  };
}

export const itemCategories = [
  "Arma",
  "Proteção",
  "Equipamento",
  "Consumível",
  "Documento",
  "Objeto",
] as const;
export const itemSchema = z.object({
  id,
  name,
  category: z.enum(itemCategories),
  description: text,
  image: portrait,
  quantity: count,
  spaces: z.number().nonnegative().nullable().default(null),
  ownerId: id.nullable(),
  equipped: z.boolean().default(false),
  notes: savedText,
});
export type Item = z.infer<typeof itemSchema>;

export function changeResource(
  current: Agent,
  key: "hp" | "effort" | "sanity",
  change: number,
): Agent {
  const value = current[key];
  if (!value || !Number.isSafeInteger(change)) return current;
  return {
    ...current,
    [key]: {
      ...value,
      current: Math.max(0, Math.min(value.max, value.current + change)),
    },
  };
}
