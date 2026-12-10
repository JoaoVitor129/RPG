import { campaignSchema, type Campaign } from "../domain/campaign";
import { harvestBestiary } from "../seeds/harvestBestiary";

export function upgradeLegacyCampaign(value: unknown): Campaign {
  const campaign = campaignSchema.parse(value);
  if (!value || typeof value !== "object" || "items" in value) return campaign;

  const creatures = campaign.creatures.map((creature) => {
    if (
      creature.id === "ceifador" &&
      creature.details.startsWith("Deslocamento 9 m; AGI 2")
    ) {
      return { ...creature, ...harvestBestiary.ceifador };
    }
    if (creature.id === "mae" && creature.name === "Mãe das Raízes") {
      return { ...creature, ...harvestBestiary.mae };
    }
    return creature;
  });
  return campaignSchema.parse({ ...campaign, creatures });
}
