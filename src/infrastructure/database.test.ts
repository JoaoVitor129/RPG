import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  IndexedCampaignRepository,
  newCampaign,
  OrdoDatabase,
  copyCampaign,
} from "./database";

describe("repositório IndexedDB", () => {
  let db: OrdoDatabase;
  let repository: IndexedCampaignRepository;
  beforeEach(() => {
    db = new OrdoDatabase("ordo-test-" + crypto.randomUUID());
    repository = new IndexedCampaignRepository(db);
  });
  afterEach(() => db.delete());

  it("semeia exatamente uma vez, inclusive depois de uma exclusão", async () => {
    await Promise.all([repository.initialize(), repository.initialize()]);
    const [first, ...others] = await repository.list();
    expect(first.name).toBe("A Última Colheita");
    expect(others).toEqual([]);
    await repository.remove(first.id);
    await repository.initialize();
    expect(await repository.list()).toEqual([]);
  });

  it("reabre o banco e persiste alterações concorrentes sem afetar outra campanha", async () => {
    const first = newCampaign("harvest", "Primeira");
    const second = copyCampaign(first, "Segunda");
    await repository.save(first);
    await repository.save(second);
    await Promise.all([
      repository.update(first.id, (c) => ({ day: c.day + 1 })),
      repository.update(first.id, (c) => ({ day: c.day + 1 })),
    ]);
    db.close();
    await db.open();
    const items = await repository.list();
    expect(items.find((c) => c.id === first.id)?.day).toBe(3);
    expect(items.find((c) => c.id === second.id)?.day).toBe(1);
  });

  it("rejeita gravação inválida e preserva o registro anterior", async () => {
    const campaign = newCampaign("empty", "Campanha vazia");
    await repository.save(campaign);
    await expect(
      repository.update(campaign.id, () => ({ name: "" })),
    ).rejects.toThrow();
    expect(await repository.list()).toEqual([campaign]);
  });
});
