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

export function rollDice(expression: string) {
  const match = /^(\d{0,2})d(100|20|12|10|8|6|4)([+-]\d{1,4})?$/i.exec(
    expression.replace(/\s/g, ""),
  );
  if (!match || Number(match[1] || 1) < 1)
    throw new Error("Use uma expressão como 1d20 ou 2d8+5.");
  const modifier = Number(match[3] ?? 0);
  const dice = Array.from(
    { length: Number(match[1] || 1) },
    () => randomIndex(Number(match[2])) + 1,
  );
  return {
    dice,
    modifier,
    total: dice.reduce((sum, die) => sum + die, modifier),
  };
}
