import { describe, expect, it } from "vitest";
import { rollDice, skillPool } from "./dice";
import { changeResource, effectiveCreature } from "./sheets";
import { harvest } from "../seeds/harvest";
import { makeId } from "./campaign";
import { rollSlide } from "../features/presentation/channel";

describe("motor de dados", () => {
  const draw =
    (...faces: number[]) =>
    () =>
      (faces.shift() ?? 1) - 1;
  it("soma, escolhe maior ou menor, aplica sinal do bônus e compara à DT", () => {
    expect(
      rollDice("3d20-2", { mode: "highest", difficulty: 14 }, draw(2, 16, 9)),
    ).toMatchObject({
      dice: [2, 16, 9],
      selected: 16,
      total: 14,
      success: true,
    });
    expect(
      rollDice("3d20+1", { mode: "lowest", difficulty: 4 }, draw(2, 16, 9)),
    ).toMatchObject({ selected: 2, total: 3, success: false });
    expect(rollDice("2d8+5", {}, draw(2, 8))).toMatchObject({
      selected: 10,
      total: 15,
      success: null,
    });
  });
  it("monta testes com o atributo, incluindo zero, e permite configurar sucesso natural", () => {
    expect(skillPool(0, 5)).toEqual({ expression: "2d20+5", mode: "lowest" });
    expect(skillPool(3, -2)).toEqual({ expression: "3d20-2", mode: "highest" });
    expect(
      rollDice(
        "2d20",
        { mode: "highest", difficulty: 50, natural20: true },
        draw(3, 20),
      ).success,
    ).toBe(true);
    expect(
      rollDice(
        "2d20",
        { mode: "lowest", difficulty: 50, natural20: true },
        draw(3, 20),
      ).success,
    ).toBe(false);
    expect(() => skillPool(-1, 0)).toThrow();
  });
  it("aplica a ameaça ao dado bruto selecionado e multiplica dados, não o bônus", () => {
    expect(
      rollDice(
        "2d20+10",
        { mode: "highest", threat: 19, multiplier: 2, criticalDamage: "1d8+3" },
        draw(19, 8, 5, 2),
      ),
    ).toMatchObject({
      critical: true,
      total: 29,
      damage: { dice: [5, 2], modifier: 3, total: 10 },
    });
    expect(
      rollDice("1d20+10", { threat: 19, criticalDamage: "1d8+3" }, draw(18))
        .damage,
    ).toBeNull();
    expect(() => rollDice("2d20", { threat: 19 })).toThrow();
  });
  it("projeta apenas rolagens públicas, sem enviar dados privados da ficha", () => {
    const entry = {
      ...rollDice("d20", { difficulty: 12 }, draw(17)),
      id: makeId(),
      label: "Percepção",
      expression: "d20",
      at: new Date().toISOString(),
      sessionId: "sessao-1",
      actorId: "agente-1",
      actorName: "Rocha",
      secret: true,
    };
    expect(rollSlide(entry)).toBeNull();
    expect(rollSlide({ ...entry, secret: false })).toEqual({
      kind: "roll",
      title: "Percepção",
      total: 17,
      body: "Rocha · DT 12 · Sucesso",
    });
  });
});
describe("fichas", () => {
  it("limita dano e recuperação, preserva a ficha de origem e aceita recursos pendentes", () => {
    const agent = { ...harvest.agents[0], hp: { current: 10, max: 15 } };
    expect(changeResource(agent, "hp", -20).hp?.current).toBe(0);
    expect(changeResource(agent, "hp", 20).hp?.current).toBe(15);
    expect(agent.hp.current).toBe(10);
    expect(changeResource(agent, "sanity", 5)).toBe(agent);
  });
  it("remove só efeitos configurados ao resolver o Enigma, sem alterar os PV", () => {
    const boss = harvest.creatures[0];
    const solved = { ...boss, solved: true };
    expect(effectiveCreature(boss).resistances).toHaveLength(2);
    expect(effectiveCreature(solved).resistances).toEqual([]);
    expect(effectiveCreature(solved).passives.map((item) => item.name)).toEqual(
      ["Imobilidade"],
    );
    expect(effectiveCreature(solved).actions).toHaveLength(3);
    expect(solved.hp).toBe(150);
  });
});
