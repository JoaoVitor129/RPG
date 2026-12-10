// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clues, places } from "./data";

describe("materiais da investigação", () => {
  it("mantém os 14 arquivos idênticos aos incorporados no acervo anterior", () => {
    const pack = JSON.parse(
      readFileSync("src/seeds/harvestIllustrations.json", "utf8"),
    );
    expect(clues).toHaveLength(14);
    clues.forEach((clue, index) => {
      const expected = Buffer.from(
        pack.evidence[index].image.split(",")[1],
        "base64",
      );
      const actual = readFileSync("public/assets/clues/" + clue.id + ".webp");
      expect(actual.equals(expected)).toBe(true);
      expect(
        clue.locations.every((id) => places.some((place) => place.id === id)),
      ).toBe(true);
    });
  });
  it.each(["dia", "noite"])(
    "fornece o PNG original na proporção 3:2 (%s)",
    (period) => {
      const file = readFileSync(
        "public/assets/maps/santa-aurora-" + period + ".png",
      );
      expect(file.subarray(1, 4).toString()).toBe("PNG");
      expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([
        1536, 1024,
      ]);
    },
  );
});
