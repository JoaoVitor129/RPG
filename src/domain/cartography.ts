import { z } from "zod";
import { asset, count, id, name, text } from "./sheets";

const percentage = z.number().min(0).max(100);
const labels = z.array(id).default([]);
const description = text.default("");
const rgb = text.regex(/^#[0-9a-fA-F]{6}$/);
export const mapKinds = {
  region: "Regional",
  town: "Cidade",
  site: "Estabelecimento",
  battle: "Combate",
} as const;
export const locationStates = {
  unknown: "Não explorado",
  visited: "Visitado",
  explored: "Explorado",
} as const;
export const locationSchema = z.object({
  id,
  name,
  hidden: z.boolean().default(false),
  image: asset.nullable().default(null),
  publicText: description,
  secret: description,
  npcIds: labels,
  evidenceIds: labels,
  timelineIds: labels,
  interiorId: id.nullable().default(null),
  status: z.enum(["unknown", "visited", "explored"]).default("unknown"),
});
export type Location = z.infer<typeof locationSchema>;

const coordinates = { x: percentage, y: percentage };
export type MapPoint = { x: number; y: number };
export const markerSchema = z.object({
  id,
  label: name,
  ...coordinates,
  hidden: z.boolean().default(false),
  locationId: id.nullable().default(null),
  color: rgb.default("#d87869"),
  note: description,
});
export const sources = ["agent", "npc", "creature"] as const;
export const tokenSchema = z.object({
  id,
  label: name,
  ...coordinates,
  hidden: z.boolean().default(false),
  color: rgb.default("#c48f66"),
  source: z
    .object({ kind: z.enum(sources), id })
    .nullable()
    .default(null),
  note: description,
});
const fogArea = z
  .object({
    id,
    mode: z.enum(["hide", "reveal"]),
    x: percentage,
    y: percentage,
    width: percentage.positive(),
    height: percentage.positive(),
  })
  .refine(
    (area) => area.x + area.width <= 100.001 && area.y + area.height <= 100.001,
    "Região fora do mapa.",
  );
export const mapSchema = z
  .object({
    id,
    name,
    kind: z.enum(["region", "town", "site", "battle"]).default("town"),
    style: z.enum(["plain", "harvest"]).default("plain"),
    image: asset.nullable().default(null),
    width: count.min(300).max(2000).default(1200),
    height: count.min(300).max(2000).default(760),
    grid: z
      .object({
        enabled: z.boolean().default(false),
        size: count.min(12).max(250).default(48),
        unit: z.number().positive().max(1000).default(1.5),
        label: text.trim().min(1).max(12).default("m"),
      })
      .prefault({}),
    markers: z.array(markerSchema).default([]),
    tokens: z.array(tokenSchema).default([]),
    fog: z
      .object({
        base: z.enum(["clear", "hidden"]).default("clear"),
        areas: z.array(fogArea).default([]),
      })
      .prefault({}),
    notes: description,
  })
  .refine(
    (map) =>
      ([map.markers, map.tokens, map.fog.areas] as { id: string }[][]).every(
        (entries) =>
          new Set(entries.map((item) => item.id)).size === entries.length,
      ),
    "IDs repetidos no mapa.",
  );
export type BattleMap = z.infer<typeof mapSchema>;
export type MapMarker = z.infer<typeof markerSchema>;
export type MapToken = z.infer<typeof tokenSchema>;
export type FogArea = z.infer<typeof fogArea>;

export function boundMapPoint(point: MapPoint): MapPoint {
  const bound = (value: number) =>
    Math.round(Math.max(0, Math.min(100, value)) * 100) / 100;
  return { x: bound(point.x), y: bound(point.y) };
}
export function fogRegion(
  first: MapPoint,
  second: MapPoint,
  mode: FogArea["mode"],
): FogArea | null {
  const a = boundMapPoint(first),
    b = boundMapPoint(second);
  const width = Math.round(Math.abs(a.x - b.x) * 100) / 100,
    height = Math.round(Math.abs(a.y - b.y) * 100) / 100;
  if (width < 0.2 || height < 0.2) return null;
  return {
    id: crypto.randomUUID(),
    mode,
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width,
    height,
  };
}
export function fogged(point: MapPoint, fog: BattleMap["fog"]): boolean {
  return fog.areas.reduce(
    (hidden, area) =>
      point.x >= area.x &&
      point.y >= area.y &&
      point.x <= area.x + area.width &&
      point.y <= area.y + area.height
        ? area.mode === "hide"
        : hidden,
    fog.base === "hidden",
  );
}
export function mapDistance(map: BattleMap, start: MapPoint, end: MapPoint) {
  const pixels = Math.hypot(
    ((end.x - start.x) * map.width) / 100,
    ((end.y - start.y) * map.height) / 100,
  );
  return (pixels / map.grid.size) * map.grid.unit;
}
export const worldPoint = (
  size: { width: number; height: number },
  point: MapPoint,
) => ({ x: (point.x * size.width) / 100, y: (point.y * size.height) / 100 });
export const percentagePoint = (
  size: { width: number; height: number },
  point: MapPoint,
) =>
  boundMapPoint({
    x: (point.x * 100) / size.width,
    y: (point.y * 100) / size.height,
  });
export function publicMapMarks(map: BattleMap, locations: Location[]) {
  return {
    markers: map.markers.flatMap((marker) => {
      const place = locations.find((item) => item.id === marker.locationId);
      if (
        marker.hidden ||
        (marker.locationId && !place) ||
        place?.hidden ||
        fogged(marker, map.fog)
      )
        return [];
      return [
        {
          label: marker.label,
          color: marker.color,
          x: marker.x,
          y: marker.y,
          description: place?.publicText ?? "",
        },
      ];
    }),
    tokens: map.tokens
      .filter((token) => !token.hidden && !fogged(token, map.fog))
      .map(({ label, color, x, y }) => ({ label, color, x, y })),
  };
}

export function defaultLegacyMap(entries: unknown[]): BattleMap[] {
  const legacy = z
    .array(
      z.object({
        id,
        name,
        x: percentage,
        y: percentage,
        hidden: z.boolean().default(false),
      }),
    )
    .safeParse(entries);
  if (!legacy.success || !legacy.data.length) return [];
  const isHarvest =
    legacy.data.some(
      (item) => item.id === "local-10" && item.name === "Pomar Valença",
    ) && legacy.data.some((item) => item.id === "local-11" && item.hidden);
  return [
    mapSchema.parse({
      id: "mapa-inicial",
      name: isHarvest ? "Santa Aurora" : "Mapa da campanha",
      kind: "town",
      style: isHarvest ? "harvest" : "plain",
      grid: {
        enabled: false,
        size: 48,
        unit: isHarvest ? 50 : 1.5,
        label: "m",
      },
      markers: legacy.data.map((entry) => ({
        id: "pin-" + entry.id,
        label: entry.name,
        x: entry.x,
        y: entry.y,
        locationId: entry.id,
        hidden: entry.hidden,
      })),
    }),
  ];
}
