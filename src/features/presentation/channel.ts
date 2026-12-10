import { z } from "zod";
import type { Evidence } from "../../domain/evidence";
import type { RollEntry } from "../../domain/dice";
import { orderedParticipants, type Combat } from "../../domain/combat";
import { database } from "../../infrastructure/database";
import { meterStage, type Meter } from "../../domain/narrative";

const publicSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("black") }),
  z.object({
    kind: z.literal("narration"),
    title: z.string(),
    body: z.string(),
  }),
  z.object({
    kind: z.literal("meter"),
    campaignId: z.string(),
    meterId: z.string(),
    title: z.string(),
    stage: z.string(),
    value: z.number().int(),
    min: z.number().int(),
    max: z.number().int(),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  }),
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
    campaignId: z.string().optional(),
    evidenceId: z.string().optional(),
    mediaId: z.string().optional(),
  }),
  z.object({
    kind: z.literal("initiative"),
    campaignId: z.string(),
    combatId: z.string(),
    title: z.string(),
    round: z.number().int().nonnegative(),
    participants: z.array(
      z.object({
        name: z.string(),
        value: z.number().int().nullable(),
        active: z.boolean(),
      }),
    ),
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
  const previous = readSlide();
  const serialized = JSON.stringify(publicSchema.parse(slide));
  localStorage.setItem(storageKey, serialized);
  if (
    previous.kind === "evidence" &&
    previous.mediaId &&
    (slide.kind !== "evidence" || slide.mediaId !== previous.mediaId)
  ) {
    void database.publicMedia.delete(previous.mediaId).catch(() => undefined);
  }
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel(channelName);
    channel.postMessage(serialized);
    channel.close();
  }
}
export function evidenceSlide(evidence: Evidence): PublicSlide {
  return evidence.revealed
    ? { kind: "evidence", title: evidence.title, body: evidence.publicText }
    : { kind: "black" };
}
export function meterSlide(campaignId: string, meter: Meter): PublicSlide {
  return meter.visibility === "public"
    ? {
        kind: "meter",
        campaignId,
        meterId: meter.id,
        title: meter.name,
        stage: meterStage(meter)?.name ?? "",
        value: meter.value,
        min: meter.min,
        max: meter.max,
        color: meter.color,
      }
    : { kind: "black" };
}
export function synchronizeMeter(campaignId: string, meter: Meter) {
  const slide = readSlide();
  if (
    slide.kind === "meter" &&
    slide.campaignId === campaignId &&
    slide.meterId === meter.id
  )
    publish(meterSlide(campaignId, meter));
}
export function clearMeterSlide(campaignId: string, meterId: string) {
  const slide = readSlide();
  if (
    slide.kind === "meter" &&
    slide.campaignId === campaignId &&
    slide.meterId === meterId
  )
    publish({ kind: "black" });
}
export async function publishEvidence(campaignId: string, evidenceId: string) {
  const evidence = (await database.campaigns.get(campaignId))?.evidence.find(
    (item) => item.id === evidenceId,
  );
  if (!evidence?.revealed)
    throw new Error("Revele a evidência antes de apresentar.");
  const mediaId =
    evidence.shareMedia && (evidence.image || evidence.document)
      ? crypto.randomUUID()
      : undefined;
  if (mediaId)
    await database.publicMedia.put({
      id: mediaId,
      image: evidence.image,
      document: evidence.document,
    });
  try {
    publish({
      kind: "evidence",
      title: evidence.title,
      body: evidence.publicText,
      campaignId,
      evidenceId: evidence.id,
      mediaId,
    });
  } catch (error) {
    if (mediaId) await database.publicMedia.delete(mediaId);
    throw error;
  }
}
export function clearEvidenceSlide(campaignId: string, evidenceId: string) {
  const slide = readSlide();
  if (
    slide.kind === "evidence" &&
    (!slide.evidenceId ||
      (slide.evidenceId === evidenceId && slide.campaignId === campaignId))
  )
    publish({ kind: "black" });
}
export function initiativeSlide(
  campaignId: string,
  combat: Combat,
): PublicSlide {
  return {
    kind: "initiative",
    campaignId,
    combatId: combat.id,
    title: combat.title,
    round: combat.frame.round,
    participants: orderedParticipants(combat.frame).map((actor) => ({
      name: actor.name,
      value: actor.initiative,
      active: combat.frame.activeId === actor.id,
    })),
  };
}
export function synchronizeInitiative(campaignId: string, combat: Combat) {
  const slide = readSlide();
  if (
    slide.kind !== "initiative" ||
    slide.campaignId !== campaignId ||
    slide.combatId !== combat.id
  )
    return;
  publish(
    combat.frame.status === "ended"
      ? { kind: "black" }
      : initiativeSlide(campaignId, combat),
  );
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
