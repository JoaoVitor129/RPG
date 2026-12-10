import { database, copyCampaign } from "../../infrastructure/database";
import {
  parseCampaign,
  serializeCampaign,
  type Campaign,
} from "../../domain/campaign";
import { upgradeLegacyCampaign } from "../../infrastructure/migrations";
import { portableCover } from "../campaigns/cover";

export async function exportBackup() {
  const campaigns = await database.campaigns.toArray();
  const active = localStorage.getItem("ordo.active");
  const entries = await Promise.all(
    campaigns.map(
      async (campaign) =>
        JSON.parse(
          serializeCampaign({
            ...campaign,
            cover: await portableCover(campaign.cover),
          }),
        ) as unknown,
    ),
  );
  return JSON.stringify({
    format: "ordo-backup",
    version: 1,
    active: campaigns.some((campaign) => campaign.id === active)
      ? active
      : null,
    campaigns: entries,
  });
}
export function readBackup(input: string): {
  campaigns: Campaign[];
  active: string | null;
} {
  const value: unknown = JSON.parse(input);
  if (
    !value ||
    typeof value !== "object" ||
    !("format" in value) ||
    value.format !== "ordo-backup" ||
    !("version" in value) ||
    value.version !== 1 ||
    !("campaigns" in value) ||
    !Array.isArray(value.campaigns) ||
    !("active" in value) ||
    (value.active !== null && typeof value.active !== "string")
  )
    throw new Error("Arquivo de backup inválido.");
  const campaigns = value.campaigns.map((entry) =>
    parseCampaign(JSON.stringify(entry), upgradeLegacyCampaign),
  );
  const ids = new Set(campaigns.map((c) => c.id));
  if (ids.size !== campaigns.length || (value.active && !ids.has(value.active)))
    throw new Error("O backup contém vínculos ou IDs repetidos inválidos.");
  return { campaigns, active: value.active };
}
export async function restoreBackup(backup: ReturnType<typeof readBackup>) {
  const cover = await portableCover("harvest").catch(() => "harvest");
  return database.transaction("rw", database.campaigns, async () => {
    const additions: Campaign[] = [];
    let active = backup.active;
    for (const source of backup.campaigns) {
      const existing = await database.campaigns.get(source.id);
      if (existing) {
        const comparable =
          existing.cover === "harvest" && source.cover === cover
            ? { ...existing, cover }
            : existing;
        if (serializeCampaign(comparable) === serializeCampaign(source))
          continue;
      }
      const restored = existing
        ? {
            ...copyCampaign(source, source.name.slice(0, 104) + " (backup)"),
            status: source.status,
          }
        : source;
      additions.push(restored);
      if (source.id === active) active = restored.id;
    }
    await database.campaigns.bulkAdd(additions);
    return { count: additions.length, active };
  });
}
