import { expect, it } from "vitest";
import { campaignSchema } from "./campaign";
import {
  fogged,
  fogRegion,
  mapDistance,
  mapSchema,
  publicMapMarks,
} from "./cartography";
import { boardSchema, publicBoard } from "./investigation";
import { harvest } from "../seeds/harvest";

it("migra os 12 locais legados para um mapa editável e preserva a Árvore oculta", () => {
  const { maps, ...legacy } = harvest;
  const old = maps[0].markers.map((marker) => ({
    id: marker.locationId,
    name: marker.label,
    x: marker.x,
    y: marker.y,
    hidden: marker.hidden,
  }));
  const recovered = campaignSchema.parse({ ...legacy, locations: old });
  expect(recovered.maps[0]).toMatchObject({
    id: "mapa-inicial",
    name: "Santa Aurora",
    style: "harvest",
  });
  expect(recovered.maps[0].markers).toHaveLength(12);
  expect(
    recovered.locations.find((item) => item.id === "local-11")?.hidden,
  ).toBe(true);
  expect(
    publicMapMarks(recovered.maps[0], recovered.locations).markers.some(
      (item) => item.label === "Árvore ancestral",
    ),
  ).toBe(false);
});

it("aplica a ordem das áreas, mede pela escala e exclui tokens e metadados privados", () => {
  const cover = fogRegion({ x: 90, y: 90 }, { x: -8, y: -5 }, "hide");
  const open = fogRegion({ x: 20, y: 20 }, { x: 50, y: 50 }, "reveal");
  expect(cover).toMatchObject({ x: 0, y: 0, width: 90, height: 90 });
  expect(fogRegion({ x: 1, y: 2 }, { x: 1.01, y: 9 }, "hide")).toBeNull();
  const map = mapSchema.parse({
    id: "t",
    name: "Teste",
    grid: { size: 60, unit: 1.5 },
    fog: { base: "hidden", areas: [cover, open] },
    tokens: [
      { id: "a", label: "Visível", x: 30, y: 25, note: "MESTRE" },
      { id: "b", label: "Oculto", x: 30, y: 25, hidden: true },
      { id: "c", label: "Neblina", x: 51, y: 25 },
    ],
  });
  expect(fogged({ x: 50, y: 50 }, map.fog)).toBe(false);
  expect(fogged({ x: 52, y: 50 }, map.fog)).toBe(true);
  expect(mapDistance(map, { x: 25, y: 25 }, { x: 35, y: 25 })).toBe(3);
  expect(publicMapMarks(map, []).tokens.map((item) => item.label)).toEqual([
    "Visível",
  ]);
  expect(JSON.stringify(publicMapMarks(map, []))).not.toContain("MESTRE");
});

it("projeta somente nós autorizados e arestas com dois extremos revelados", () => {
  const board = boardSchema.parse({
    nodes: [
      {
        id: "a",
        title: "Nome antigo",
        kind: "document",
        x: 0,
        y: 0,
        visible: true,
        source: { kind: "evidence", id: harvest.evidence[0].id },
        secret: "segredo interno",
      },
      {
        id: "b",
        title: "Hipótese",
        kind: "hypothesis",
        x: 200,
        y: 0,
        visible: true,
        publicText: "Uma hipótese pública",
        secret: "mestre",
      },
      {
        id: "c",
        title: "Árvore ancestral",
        kind: "location",
        x: 0,
        y: 300,
        visible: true,
        source: { kind: "location", id: "local-11" },
      },
    ],
    edges: [
      { id: "ab", from: "a", to: "b", label: "Sustenta", visible: true },
      { id: "bc", from: "b", to: "c", visible: true },
    ],
  });
  const hidden = publicBoard({ ...harvest, board });
  expect(hidden.nodes.map((item) => item.id)).toEqual(["b"]);
  expect(hidden.edges).toEqual([]);
  const evidence = harvest.evidence.map((item, index) =>
    index === 0 ? { ...item, revealed: true } : item,
  );
  const revealed = publicBoard({ ...harvest, board, evidence });
  expect(revealed.nodes.map((item) => item.title)).toEqual([
    evidence[0].title,
    "Hipótese",
  ]);
  expect(revealed.edges.map((edge) => edge.id)).toEqual(["ab"]);
  expect(JSON.stringify(revealed)).not.toMatch(
    /segredo interno|Árvore ancestral|source/,
  );
});
it("preserva o quadro inicial e bloqueia conexões órfãs", () => {
  expect(harvest.board.nodes).toHaveLength(16);
  expect(harvest.board.edges).toHaveLength(18);
  expect(
    boardSchema.safeParse({
      nodes: [],
      edges: [{ id: "r", from: "a", to: "b" }],
    }).success,
  ).toBe(false);
});
