import { upgradeLegacyCampaign } from "./migrations";
import Dexie, { type EntityTable } from "dexie";
import {
  blankCampaign,
  campaignSchema,
  makeId,
  type Campaign,
} from "../domain/campaign";
import { harvest } from "../seeds/harvest";
import { npcCombat } from "../domain/sheets";
import { previousHarvestCombatNpcs } from "../seeds/harvestTable";
import {
  ceifadorTactics,
  devoto,
  harvestCombatNpcs,
} from "../seeds/harvestCombat";
import assetUrl from "../seeds/harvestIllustrations.json?url";
import {
  installHarvestIllustrations,
  type Illustrations,
} from "../seeds/installHarvestIllustrations";

export type PublicMedia = {
  id: string;
  image: string | null;
  document: import("../domain/evidence").EvidenceDocument | null;
};
export class OrdoDatabase extends Dexie {
  publicMedia!: EntityTable<PublicMedia, "id">;
  campaigns!: EntityTable<Campaign, "id">;
  metadata!: EntityTable<{ key: string }, "key">;
  constructor(name = "ordo-central") {
    super(name);
    this.version(1).stores({
      campaigns: "id, status, createdAt",
      metadata: "key",
    });
    this.version(2)
      .stores({ campaigns: "id, status, createdAt", metadata: "key" })
      .upgrade(async (transaction) => {
        const table = transaction.table<Campaign, string>("campaigns");
        const values = await table.toArray();
        await table.bulkPut(values.map(upgradeLegacyCampaign));
      });
    this.version(3)
      .stores({
        campaigns: "id, status, createdAt",
        metadata: "key",
        publicMedia: "id",
      })
      .upgrade(async (transaction) => {
        const table = transaction.table<Campaign, string>("campaigns");
        await table.bulkPut((await table.toArray()).map(upgradeLegacyCampaign));
      });
    this.version(4)
      .stores({
        campaigns: "id, status, createdAt",
        metadata: "key",
        publicMedia: "id",
      })
      .upgrade(async (transaction) => {
        const table = transaction.table<Campaign, string>("campaigns");
        await table.bulkPut((await table.toArray()).map(upgradeLegacyCampaign));
      });
    this.version(5)
      .stores({
        campaigns: "id, status, createdAt",
        metadata: "key",
        publicMedia: "id",
      })
      .upgrade(async (transaction) => {
        const table = transaction.table<Campaign, string>("campaigns");
        await table.bulkPut((await table.toArray()).map(upgradeLegacyCampaign));
      });
    this.version(6).upgrade((transaction) =>
      transaction
        .table<Campaign, string>("campaigns")
        .toCollection()
        .modify((campaign) => {
          for (const npc of campaign.npcs) {
            if (npc.combat) npc.combat = npcCombat.parse(npc.combat);
          }
        }),
    );
  }
}

export type CampaignChange = (campaign: Campaign) => Partial<Campaign>;

export interface CampaignRepository {
  initialize(): Promise<void>;
  list(): Promise<Campaign[]>;
  save(campaign: Campaign): Promise<string>;
  update(id: string, change: CampaignChange): Promise<void>;
  remove(id: string): Promise<void>;
}

export class IndexedCampaignRepository implements CampaignRepository {
  constructor(
    private readonly db: OrdoDatabase,
    private readonly loadIllustrations?: () => Promise<Illustrations>,
  ) {}

  async initialize() {
    await this.db.transaction(
      "rw",
      this.db.campaigns,
      this.db.metadata,
      async () => {
        if (!(await this.db.metadata.get("harvest-v1"))) {
          if (!(await this.db.campaigns.get(harvest.id))) {
            await this.db.campaigns.add(campaignSchema.parse(harvest));
          }
          await this.db.metadata.add({ key: "harvest-v1" });
        }
        const key = "harvest-combat-npcs-v2";
        if (await this.db.metadata.get(key)) return;
        const current = await this.db.campaigns.get(harvest.id);
        if (current) {
          const hadOldProfiles = await this.db.metadata.get(
            "harvest-combat-npcs-v1",
          );
          const npcs = current.npcs.map((npc) => {
            const previous = previousHarvestCombatNpcs[npc.id];
            const next = harvestCombatNpcs[npc.id];
            if (!previous || !next) return npc;
            if (!npc.combat)
              return hadOldProfiles ? npc : { ...npc, combat: next };
            const legacy =
              !npc.combat.attacks?.length &&
              npc.combat.actions === previous.actions &&
              npc.combat.initiative === previous.initiative &&
              npc.combat.hp === previous.hp &&
              npc.combat.defense === previous.defense;
            return legacy ? { ...npc, combat: next } : npc;
          });
          if (!npcs.some((npc) => npc.id === devoto.id)) npcs.push(devoto);
          const creatures = current.creatures.map((creature) =>
            creature.id === "ceifador"
              ? {
                  ...creature,
                  special: creature.special || ceifadorTactics.special,
                  phases: creature.phases || ceifadorTactics.phases,
                  actions: creature.actions.map((action) =>
                    action.name === "Raízes da Colheita" &&
                    action.description ===
                      "Alcance curto. Falha aplica agarrado. Defina duração e forma de escapar para a mesa."
                      ? {
                          ...action,
                          description:
                            "Alcance curto, um alvo. Na falha fica agarrado. O alvo pode gastar uma ação e tentar Atletismo DT 20 para se soltar.",
                        }
                      : action,
                  ),
                }
              : creature,
          );
          await this.db.campaigns.update(current.id, { npcs, creatures });
        }
        await this.db.metadata.add({ key });
      },
    );
    const key = "harvest-illustrations-v1";
    if (
      !this.loadIllustrations ||
      (await this.db.metadata.get(key)) ||
      !(await this.db.campaigns.get(harvest.id))
    )
      return;
    const pack = await this.loadIllustrations().catch(() => null);
    if (!pack) return;
    await this.db.transaction(
      "rw",
      this.db.campaigns,
      this.db.metadata,
      async () => {
        if (await this.db.metadata.get(key)) return;
        const current = await this.db.campaigns.get(harvest.id);
        if (!current) return;
        await this.db.campaigns.put(
          campaignSchema.parse(installHarvestIllustrations(current, pack)),
        );
        await this.db.metadata.add({ key });
      },
    );
  }

  list() {
    return this.db.campaigns.orderBy("createdAt").toArray();
  }

  save(campaign: Campaign) {
    return this.db.campaigns.add(campaignSchema.parse(campaign));
  }

  update(id: string, change: CampaignChange) {
    return this.db.transaction("rw", this.db.campaigns, async () => {
      const current = await this.db.campaigns.get(id);
      if (!current) throw new Error("Campanha não encontrada.");
      await this.db.campaigns.put(
        campaignSchema.parse({
          ...current,
          ...change(current),
          id,
          createdAt: current.createdAt,
        }),
      );
    });
  }

  remove(id: string) {
    return this.db.campaigns.delete(id);
  }
}

export const database = new OrdoDatabase();
export const repository = new IndexedCampaignRepository(database, async () => {
  const response = await fetch(assetUrl, {
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error("Ilustrações indisponíveis.");
  return response.json();
});

export function copyCampaign(
  campaign: Campaign,
  name = campaign.name,
): Campaign {
  return {
    ...structuredClone(campaign),
    id: makeId(),
    createdAt: new Date().toISOString(),
    name: name.slice(0, 120),
    status: "active",
  };
}

export function newCampaign(
  template: "empty" | "harvest",
  name: string,
): Campaign {
  return template === "harvest"
    ? copyCampaign(harvest, name)
    : { ...blankCampaign(), name };
}
