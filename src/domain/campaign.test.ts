import { describe, expect, it } from "vitest";
import {
  advanceClock,
  changeMeter,
  parseCampaign,
  serializeCampaign,
} from "./campaign";
import { randomIndex, rollDice } from "./dice";
import { harvest } from "../seeds/harvest";
import { evidenceSlide } from "../features/presentation/channel";

describe("campanha e ferramentas de mesa", () => {
  it("valida o seed e preserva todas as referências das fontes", () => {
    const campaign = parseCampaign(serializeCampaign(harvest));
    expect(campaign).toEqual(harvest);
    expect(campaign.agents).toHaveLength(5);
    expect(campaign.sessions).toHaveLength(5);
    expect(campaign.eventTables[0].entries).toHaveLength(12);
    expect(
      campaign.locations.filter((item) => item.hidden).map((item) => item.name),
    ).toEqual(["Árvore ancestral"]);
    for (const revelation of campaign.revelations) {
      expect(new Set(revelation.sources).size).toBeGreaterThanOrEqual(3);
      expect(
        revelation.sources.every((id) =>
          campaign.evidence.some((evidence) => evidence.id === id),
        ),
      ).toBe(true);
    }
  });

  it("recusa formatos desconhecidos, referências quebradas e dados inválidos", () => {
    expect(() => parseCampaign('{"version":2}')).toThrow();
    expect(() =>
      parseCampaign(
        serializeCampaign({ ...harvest, activeSession: "ausente" }),
      ),
    ).toThrow();
    expect(() =>
      parseCampaign(
        serializeCampaign({
          ...harvest,
          agents: [harvest.agents[0], harvest.agents[0]],
        }),
      ),
    ).toThrow();
    expect(() =>
      parseCampaign(
        serializeCampaign({
          ...harvest,
          cover: "https://example.invalid/image.png" as CampaignCover,
        }),
      ),
    ).toThrow();
  });

  it("limita o medidor e registra somente alterações efetivas", () => {
    const meter = harvest.meters[0];
    expect(changeMeter(meter, -1)).toBe(meter);
    const updated = changeMeter(meter, 20);
    expect(updated.value).toBe(5);
    expect(updated.history).toHaveLength(1);
    expect(changeMeter(updated, -1).value).toBe(4);
  });

  it("avança a madrugada para o próximo dia e respeita o fim do ciclo", () => {
    expect(advanceClock({ ...harvest, period: 3 }, false)).toEqual({
      day: 2,
      period: 0,
    });
    expect(advanceClock(harvest, true)).toEqual({ day: 2, period: 0 });
    expect(advanceClock({ ...harvest, day: 7, period: 3 }, false)).toEqual({
      day: 7,
      period: 3,
    });
  });

  it("aplica modificador, lança apenas faces válidas e rejeita expressões fora da gramática", () => {
    const result = rollDice("2d8 - 5");
    expect(result.dice).toHaveLength(2);
    expect(result.dice.every((die) => die >= 1 && die <= 8)).toBe(true);
    expect(result.total).toBe(result.dice[0] + result.dice[1] - 5);
    expect(randomIndex(1)).toBe(0);
    expect(() => rollDice("0d20")).toThrow();
    expect(() => rollDice("1d13")).toThrow();
  });

  it("projeta somente dados públicos de evidências reveladas", () => {
    const evidence = harvest.evidence[0];
    expect(evidenceSlide(evidence)).toEqual({ kind: "black" });
    expect(evidenceSlide({ ...evidence, revealed: true })).toEqual({
      kind: "evidence",
      title: evidence.title,
      body: evidence.publicText,
    });
  });
});

type CampaignCover = typeof harvest.cover;
