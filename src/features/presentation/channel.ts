import { z } from "zod";
import type { Evidence } from "../../domain/evidence";
import type { RollEntry } from "../../domain/dice";
import { orderedParticipants, type Combat } from "../../domain/combat";
import { database } from "../../infrastructure/database";
import { meterStage, type Meter } from "../../domain/narrative";
import type { BattleMap, Location } from "../../domain/cartography";
import { publicBoard, publicBoardSchema } from "../../domain/investigation";
import type { Campaign } from "../../domain/campaign";

const publicSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("black") }),
  z.object({
    kind: z.literal("portrait"),
    title: z.string(),
    body: z.string(),
    mediaId: z.string(),
  }),
  z.object({
    kind: z.literal("map"),
    campaignId: z.string(),
    mapId: z.string(),
    mediaId: z.string(),
    title: z.string(),
    locations: z.array(
      z.object({ label: z.string(), description: z.string() }),
    ),
  }),
  z.object({
    kind: z.literal("board"),
    campaignId: z.string(),
    board: publicBoardSchema,
  }),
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
let publication = 0;

export async function publishPortrait(
  title: string,
  body: string,
  image: string | null,
) {
  if (!image) {
    publish({ kind: "narration", title, body });
    return;
  }
  const request = ++publication;
  const mediaId = crypto.randomUUID();
  await database.publicMedia.put({ id: mediaId, image, document: null });
  if (request !== publication) {
    await database.publicMedia.delete(mediaId);
    return;
  }
  try {
    publish({ kind: "portrait", title, body, mediaId });
  } catch (error) {
    await database.publicMedia.delete(mediaId);
    throw error;
  }
}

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
  publication++;
  const previous = readSlide();
  const serialized = JSON.stringify(publicSchema.parse(slide));
  localStorage.setItem(storageKey, serialized);
  if (
    "mediaId" in previous &&
    previous.mediaId &&
    (!("mediaId" in slide) || slide.mediaId !== previous.mediaId)
  ) {
    void database.publicMedia.delete(previous.mediaId).catch(() => undefined);
  }
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel(channelName);
    channel.postMessage(serialized);
    channel.close();
  }
}

export async function publishMap(
  campaignId: string,
  map: BattleMap,
  locations: Location[],
  refresh = false,
) {
  const before = localStorage.getItem(storageKey);
  if (refresh) {
    const slide = readSlide(before ?? "");
    if (
      slide.kind !== "map" ||
      slide.campaignId !== campaignId ||
      slide.mapId !== map.id
    )
      return;
  }
  const ticket = ++publication;
  const { publicMapImage } = await import("../maps/mapArtwork");
  const image = await publicMapImage(map, locations);
  const current = () =>
    ticket === publication && localStorage.getItem(storageKey) === before;
  if (!current()) return;
  const mediaId = crypto.randomUUID();
  await database.publicMedia.put({
    id: mediaId,
    image: image.image,
    document: null,
  });
  if (!current()) {
    await database.publicMedia.delete(mediaId);
    return;
  }
  try {
    publish({
      kind: "map",
      campaignId,
      mapId: map.id,
      mediaId,
      title: map.name,
      locations: image.markers.map(({ label, description }) => ({
        label,
        description,
      })),
    });
  } catch (error) {
    await database.publicMedia.delete(mediaId);
    throw error;
  }
}

export function boardSlide(campaign: Campaign): PublicSlide {
  return {
    kind: "board",
    campaignId: campaign.id,
    board: publicBoard(campaign),
  };
}

export async function synchronizeInvestigationViews(campaignId: string) {
  const slide = readSlide();
  if (
    (slide.kind !== "map" && slide.kind !== "board") ||
    slide.campaignId !== campaignId
  )
    return;
  const campaign = await database.campaigns.get(campaignId);
  if (!campaign) return;
  const active = readSlide();
  if (slide.kind === "board") {
    if (active.kind === "board" && active.campaignId === campaign.id)
      publish(boardSlide(campaign));
  } else if (
    active.kind === "map" &&
    active.campaignId === campaign.id &&
    active.mapId === slide.mapId
  ) {
    const map = campaign.maps.find((item) => item.id === active.mapId);
    if (map) await publishMap(campaign.id, map, campaign.locations, true);
    else publish({ kind: "black" });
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
