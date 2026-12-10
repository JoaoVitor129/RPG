import { campaignSchema, type Campaign } from "../domain/campaign";
import { harvestBestiary } from "../seeds/harvestBestiary";
import { harvestEvidenceContext } from "../seeds/harvestEvidence";
import { creatureSchema } from "../domain/sheets";

export function upgradeLegacyCampaign(value: unknown): Campaign {
  const campaign = campaignSchema.parse(value);
  if (!value || typeof value !== "object") return campaign;

  if (!("items" in value)) {
    campaign.creatures = creatureSchema.array().parse(
      campaign.creatures.map((creature) => {
        if (
          creature.id === "ceifador" &&
          creature.details.startsWith("Deslocamento 9 m; AGI 2")
        )
          return { ...creature, ...harvestBestiary.ceifador };
        if (creature.id === "mae" && creature.name === "Mãe das Raízes")
          return { ...creature, ...harvestBestiary.mae };
        return creature;
      }),
    );
  }

  // Campaigns cloned from the starter keep its internal record IDs.
  const seedIds = new Set(campaign.evidence.map((record) => record.id));
  if (
    !("combats" in value) &&
    ["augusto", "investigador", "sacrificios"].every((id) => seedIds.has(id))
  ) {
    campaign.evidence = campaign.evidence.map((record) => {
      const context = Object.hasOwn(harvestEvidenceContext, record.id)
        ? harvestEvidenceContext[record.id]
        : undefined;
      if (!context) return record;
      return {
        ...record,
        locationId:
          record.locationId ??
          (campaign.locations.some((item) => item.id === context.locationId)
            ? context.locationId
            : null),
        npcId:
          record.npcId ??
          (campaign.npcs.some((item) => item.id === context.npcId)
            ? context.npcId
            : null),
        sessionId:
          record.sessionId ??
          (campaign.sessions.some((item) => item.id === context.sessionId)
            ? context.sessionId
            : null),
        suggestedTest: record.suggestedTest || context.suggestedTest,
      };
    });
  }
  return campaign;
}
