import { z } from "zod";
import type { Evidence } from "../../domain/campaign";
import type { RollEntry } from "../../domain/dice";

const publicSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("black") }),
  z.object({
    kind: z.literal("roll"),
    title: z.string(),
    body: z.string(),
    total: z.number(),
  }),
  z.object({
    kind: z.literal("evidence"),
    title: z.string(),
    body: z.string(),
  }),
]);
export type PublicSlide = z.infer<typeof publicSchema>;
const storageKey = "ordo.public-slide";
export const channelName = storageKey;

export function readSlide(
  value = localStorage.getItem(storageKey) ?? "",
): PublicSlide {
  try {
    return publicSchema.parse(JSON.parse(value));
  } catch {
    return { kind: "black" };
  }
}
export function publish(slide: PublicSlide) {
  const serialized = JSON.stringify(publicSchema.parse(slide));
  localStorage.setItem(storageKey, serialized);
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(channelName);
  channel.postMessage(serialized);
  channel.close();
}
export function evidenceSlide(evidence: Evidence): PublicSlide {
  return evidence.revealed
    ? { kind: "evidence", title: evidence.title, body: evidence.publicText }
    : { kind: "black" };
}
export function rollSlide(roll: RollEntry): PublicSlide | null {
  if (roll.secret) return null;
  const outcome =
    roll.difficulty === null
      ? ""
      : ` · DT ${roll.difficulty} · ${roll.success ? "Sucesso" : "Falha"}`;
  return {
    kind: "roll",
    title: roll.label,
    total: roll.total,
    body: (roll.actorName || "Mestre") + outcome,
  };
}
