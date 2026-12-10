import { z } from "zod";
import type { Campaign } from "./campaign";
import { count, id, name, text } from "./sheets";

export const nodeKinds = {
  person: "Pessoa",
  location: "Local",
  document: "Documento",
  object: "Objeto",
  event: "Acontecimento",
  creature: "Criatura",
  hypothesis: "Hipótese",
  revelation: "Revelação",
} as const;
export const referenceKinds = [
  "agent",
  "npc",
  "location",
  "evidence",
  "item",
  "timeline",
  "creature",
] as const;
export const boardNodeSchema = z.object({
  id,
  title: name,
  kind: z.enum([
    "person",
    "location",
    "document",
    "object",
    "event",
    "creature",
    "hypothesis",
    "revelation",
  ]),
  x: count.max(2000),
  y: count.max(1300),
  visible: z.boolean().default(false),
  publicText: text.default(""),
  secret: text.default(""),
  source: z
    .object({ kind: z.enum(referenceKinds), id })
    .nullable()
    .default(null),
});
export const boardEdgeSchema = z
  .object({
    id,
    from: id,
    to: id,
    label: text.trim().max(120).default(""),
    visible: z.boolean().default(false),
  })
  .refine((edge) => edge.from !== edge.to, "Vincule dois nós diferentes.");
export const boardSchema = z
  .object({
    nodes: z.array(boardNodeSchema).default([]),
    edges: z.array(boardEdgeSchema).default([]),
  })
  .superRefine((board, context) => {
    const ids = new Set(board.nodes.map((item) => item.id));
    if (
      ids.size !== board.nodes.length ||
      new Set(board.edges.map((item) => item.id)).size !== board.edges.length ||
      board.edges.some((edge) => !ids.has(edge.from) || !ids.has(edge.to))
    ) {
      context.addIssue({
        code: "custom",
        message: "O quadro tem IDs repetidos ou conexões sem nó.",
      });
    }
  });
export type InvestigationBoard = z.infer<typeof boardSchema>;
export type BoardNode = z.infer<typeof boardNodeSchema>;
export type BoardEdge = z.infer<typeof boardEdgeSchema>;
export const boardSize = { width: 2000, height: 1300 };
export const nodeSize = { width: 196, height: 88 };

export const publicBoardSchema = z.object({
  nodes: z.array(
    boardNodeSchema.pick({
      id: true,
      title: true,
      kind: true,
      x: true,
      y: true,
      publicText: true,
    }),
  ),
  edges: z.array(z.object({ id, from: id, to: id, label: text })),
});
export type PublicBoard = z.infer<typeof publicBoardSchema>;
type BoardCampaign = Pick<
  Campaign,
  | "board"
  | "evidence"
  | "locations"
  | "agents"
  | "npcs"
  | "creatures"
  | "items"
  | "timeline"
>;

function publicReference(
  campaign: BoardCampaign,
  source: NonNullable<BoardNode["source"]>,
) {
  switch (source.kind) {
    case "evidence": {
      const item = campaign.evidence.find((item) => item.id === source.id);
      return item?.revealed
        ? { title: item.title, text: item.publicText }
        : null;
    }
    case "location": {
      const item = campaign.locations.find((item) => item.id === source.id);
      return item && !item.hidden
        ? { title: item.name, text: item.publicText }
        : null;
    }
    case "npc": {
      const item = campaign.npcs.find((item) => item.id === source.id);
      return item ? { title: item.name, text: item.publicText } : null;
    }
    case "agent":
    case "creature":
    case "item":
    case "timeline": {
      // Only explicitly written public copy is projected for these references.
      const records =
        source.kind === "agent"
          ? campaign.agents
          : source.kind === "creature"
            ? campaign.creatures
            : source.kind === "item"
              ? campaign.items
              : campaign.timeline;
      return records.some((item) => item.id === source.id) ? undefined : null;
    }
  }
}
export function publicBoard(campaign: BoardCampaign): PublicBoard {
  const nodes = campaign.board.nodes.flatMap((node) => {
    if (!node.visible) return [];
    const reference = node.source
      ? publicReference(campaign, node.source)
      : undefined;
    if (reference === null) return [];
    return [
      {
        id: node.id,
        kind: node.kind,
        x: node.x,
        y: node.y,
        title: reference?.title ?? node.title,
        publicText: reference?.text ?? node.publicText,
      },
    ];
  });
  const ids = new Set(nodes.map((node) => node.id));
  const edges = campaign.board.edges
    .filter((edge) => edge.visible && ids.has(edge.from) && ids.has(edge.to))
    .map(({ id, from, to, label }) => ({ id, from, to, label }));
  return { nodes, edges };
}

export function seedBoard(
  evidence: unknown,
  revelations: unknown,
): InvestigationBoard {
  const evidenceList = z
    .array(z.object({ id, title: name, type: text, publicText: text }))
    .safeParse(evidence);
  const revelationList = z
    .array(z.object({ title: name, sources: z.array(id) }))
    .safeParse(revelations);
  if (
    !evidenceList.success ||
    !revelationList.success ||
    !revelationList.data.length
  )
    return { nodes: [], edges: [] };
  const clues = evidenceList.data.slice(0, 40);
  const available = new Set(clues.map((item) => item.id));
  const reveals = revelationList.data.slice(0, 28);
  return boardSchema.parse({
    nodes: [
      ...clues.map((item, index) => ({
        id: "quadro-e-" + item.id,
        title: item.title,
        kind:
          item.type === "Objeto" || item.type === "Símbolo"
            ? "object"
            : "document",
        x: 72 + (index % 5) * 260,
        y: 120 + Math.floor(index / 5) * 126,
        source: { kind: "evidence", id: item.id },
        publicText: item.publicText,
      })),
      ...reveals.map((item, index) => ({
        id: "quadro-r-" + index,
        title: item.title,
        kind: "revelation",
        x: 1400 + (index % 2) * 260,
        y: 120 + Math.floor(index / 2) * 138,
      })),
    ],
    edges: reveals.flatMap((item, index) =>
      [...new Set(item.sources)]
        .filter((source) => available.has(source))
        .map((source, i) => ({
          id: "quadro-v-" + index + "-" + i,
          from: "quadro-e-" + source,
          to: "quadro-r-" + index,
          label: "Sustenta",
        })),
    ),
  });
}
