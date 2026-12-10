import { create } from "zustand";
import type { Campaign } from "../domain/campaign";
import { repository, type CampaignChange } from "../infrastructure/database";
import {
  publish,
  synchronizeInvestigationViews,
} from "../features/presentation/channel";

type Workspace = {
  campaigns: Campaign[];
  selected: string | null;
  loading: boolean;
  error: string;
  notice: string;
  load: () => Promise<void>;
  select: (id: string | null) => void;
  save: (campaign: Campaign) => Promise<void>;
  update: (
    id: string,
    change: CampaignChange,
    notice?: string,
  ) => Promise<void>;
  remove: (id: string) => Promise<void>;
  feedback: (notice: string) => void;
  clear: () => void;
};

let queue: Promise<void> = Promise.resolve();
export const useWorkspace = create<Workspace>((set, get) => {
  async function refresh(
    preferred = get().selected ?? localStorage.getItem("ordo.active"),
  ) {
    const campaigns = await repository.list();
    const active =
      campaigns.find(
        (item) => item.id === preferred && item.status === "active",
      ) ?? campaigns.find((item) => item.status === "active");
    get().select(active?.id ?? null);
    set({ campaigns });
  }

  function run(task: () => Promise<void>) {
    const result = queue
      .then(async () => {
        await task();
        set({ error: "" });
      })
      .catch((error: unknown) => {
        set({
          notice: "",
          error:
            error instanceof Error
              ? error.message
              : "Não foi possível salvar os dados.",
        });
        throw error;
      });
    queue = result.catch(() => undefined);
    return result;
  }

  return {
    campaigns: [],
    selected: null,
    loading: true,
    error: "",
    notice: "",
    load: async () => {
      set({ loading: true });
      try {
        await run(async () => {
          await repository.initialize();
          await refresh();
        });
      } catch {
        /* The error is already available in the store. */
      } finally {
        set({ loading: false });
      }
    },
    select: (id) => {
      if (localStorage.getItem("ordo.active") !== id)
        publish({ kind: "black" });
      if (id) localStorage.setItem("ordo.active", id);
      else localStorage.removeItem("ordo.active");
      set({ selected: id });
    },
    save: (campaign) =>
      run(async () => {
        await repository.save(campaign);
        await refresh(campaign.id);
        set({ notice: "Campanha salva neste dispositivo." });
      }),
    update: (id, change, notice) =>
      run(async () => {
        let sync = false;
        await repository.update(id, (current) => {
          const patch = change(current);
          sync = [
            "maps",
            "board",
            "locations",
            "evidence",
            "agents",
            "npcs",
            "creatures",
            "items",
            "timeline",
          ].some((key) => key in patch);
          return patch;
        });
        await refresh();
        if (notice) set({ notice });
        if (sync)
          await synchronizeInvestigationViews(id).catch(() => {
            set({
              notice:
                "Dados salvos. Não foi possível atualizar a apresentação.",
            });
          });
      }),
    remove: (id) =>
      run(async () => {
        await repository.remove(id);
        await refresh();
        set({ notice: "Campanha excluída." });
      }),
    feedback: (notice) => set({ error: "", notice }),
    clear: () => set({ error: "", notice: "" }),
  };
});

export function useCampaign() {
  return useWorkspace((state) =>
    state.campaigns.find((item) => item.id === state.selected),
  );
}

export function safe(action: Promise<unknown>) {
  void action.catch(() => undefined);
}
