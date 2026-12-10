import { z } from "zod";

export const modes = ["sum", "highest", "lowest"] as const;
export type DiceMode = (typeof modes)[number];
export const labels = {
  sum: "Somar dados",
  highest: "Maior dado",
  lowest: "Menor dado",
} as const;
const diceFaces = new Set([4, 6, 8, 10, 12, 20, 100]);

export function randomIndex(length: number): number {
  if (!Number.isInteger(length) || length < 1 || length > 2 ** 32)
    throw new Error("Intervalo de sorteio inválido.");
  const buffer = new Uint32Array(1);
  const limit = Math.floor(2 ** 32 / length) * length;
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);
  return buffer[0] % length;
}

type RollOptions = {
  mode?: DiceMode;
  difficulty?: number;
  natural20?: boolean;
  threat?: number;
  multiplier?: number;
  criticalDamage?: string;
};

const resultSchema = z.object({
  dice: z.array(z.number().int().positive()),
  faces: z.number().int().positive(),
  modifier: z.number().int(),
  selected: z.number().int(),
  total: z.number().int(),
  mode: z.enum(modes),
  difficulty: z.number().int().nonnegative().nullable(),
  success: z.boolean().nullable(),
  critical: z.boolean(),
  multiplier: z.number().int().min(2).max(10).nullable(),
  damage: z
    .object({
      expression: z.string(),
      dice: z.array(z.number().int().positive()),
      modifier: z.number().int(),
      total: z.number().int(),
    })
    .nullable(),
});
export type RollResult = z.infer<typeof resultSchema>;
export const rollEntrySchema = resultSchema.extend({
  id: z.string(),
  expression: z.string(),
  label: z.string(),
  at: z.iso.datetime(),
  sessionId: z.string().nullable(),
  actorId: z.string().nullable(),
  actorName: z.string(),
  secret: z.boolean(),
});
export type RollEntry = z.infer<typeof rollEntrySchema>;

function parseExpression(expression: string) {
  const match = /^(\d{0,2})d(100|20|12|10|8|6|4)([+-]\d{1,4})?$/i.exec(
    expression.replace(/\s/g, ""),
  );
  const count = Number(match?.[1] || 1);
  const faces = Number(match?.[2]);
  if (!match || count < 1 || !diceFaces.has(faces))
    throw new Error("Use uma expressão como 1d20 ou 2d8+5.");
  return { count, faces, modifier: Number(match[3] ?? 0) };
}

export function rollDice(
  expression: string,
  options: RollOptions = {},
  draw = randomIndex,
): RollResult {
  const { count, faces, modifier } = parseExpression(expression);
  const {
    mode = "sum",
    difficulty,
    natural20 = false,
    threat,
    multiplier = 2,
    criticalDamage,
  } = options;
  if (
    difficulty !== undefined &&
    (!Number.isSafeInteger(difficulty) || difficulty < 0)
  )
    throw new Error("Informe uma DT inteira a partir de zero.");
  if (
    threat !== undefined &&
    (faces !== 20 ||
      (count > 1 && mode === "sum") ||
      !Number.isInteger(threat) ||
      threat < 1 ||
      threat > 20)
  ) {
    throw new Error(
      "A margem de ameaça exige um d20 selecionado e um valor de 1 a 20.",
    );
  }
  if (
    threat !== undefined &&
    (!Number.isInteger(multiplier) || multiplier < 2 || multiplier > 10)
  )
    throw new Error("O multiplicador deve estar entre 2 e 10.");
  const damageSpec = criticalDamage ? parseExpression(criticalDamage) : null;
  if (damageSpec && threat === undefined)
    throw new Error("Configure a margem de ameaça para rolar dano crítico.");
  const dice = Array.from({ length: count }, () => draw(faces) + 1);
  const selected =
    mode === "sum"
      ? dice.reduce((sum, die) => sum + die, 0)
      : mode === "highest"
        ? Math.max(...dice)
        : Math.min(...dice);
  const total = selected + modifier;
  const critical = threat !== undefined && selected >= threat;
  const success =
    difficulty === undefined
      ? null
      : (natural20 &&
          faces === 20 &&
          (count === 1 || mode !== "sum") &&
          selected === 20) ||
        total >= difficulty;
  let damage: RollResult["damage"] = null;
  if (damageSpec && critical && criticalDamage) {
    const damageDice = Array.from(
      { length: damageSpec.count * multiplier },
      () => draw(damageSpec.faces) + 1,
    );
    damage = {
      expression: criticalDamage,
      dice: damageDice,
      modifier: damageSpec.modifier,
      total: damageDice.reduce((sum, die) => sum + die, damageSpec.modifier),
    };
  }
  return {
    dice,
    faces,
    modifier,
    selected,
    total,
    mode,
    difficulty: difficulty ?? null,
    success,
    critical,
    multiplier: threat === undefined ? null : multiplier,
    damage,
  };
}

export function skillPool(attribute: number, bonus: number) {
  if (!Number.isInteger(attribute) || attribute < 0 || attribute > 99)
    throw new Error("Configure o atributo da perícia primeiro.");
  if (!Number.isInteger(bonus) || Math.abs(bonus) > 9999)
    throw new Error("Bônus inválido.");
  return {
    expression: `${attribute || 2}d20${bonus === 0 ? "" : bonus > 0 ? "+" + bonus : bonus}`,
    mode: (attribute === 0 ? "lowest" : "highest") as DiceMode,
  };
}
