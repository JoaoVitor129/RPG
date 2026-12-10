import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import type { Campaign } from "../../domain/campaign";
import { resetProgress } from "../../domain/reset";
import { useWorkspace } from "../../stores/workspace";
import { publish, readSlide } from "../presentation/channel";

export function ResetCampaign({
  campaign,
  iconOnly = false,
}: {
  campaign: Campaign;
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState("");
  const update = useWorkspace((state) => state.update);
  return (
    <>
      <Button
        size={iconOnly ? "icon" : "normal"}
        onClick={() => {
          setIssue("");
          setOpen(true);
        }}
        title="Resetar campanha"
        aria-label={"Resetar campanha " + campaign.name}
      >
        <RotateCcw size={16} />
        {!iconOnly && "Resetar campanha"}
      </Button>
      {open && (
        <Dialog title="Resetar campanha" close={() => setOpen(false)}>
          <p>
            <strong>{campaign.name}</strong> volta à primeira sessão, na manhã
            do dia 1. O reset restaura os medidores aos valores iniciais,
            devolve cenas e acontecimentos concluídos ao estado pendente, oculta
            as evidências e o quadro público, reinicia a exploração, recupera os
            recursos dos agentes e limpa condições, combates, rolagens e o
            histórico de eventos.
          </p>
          <p>
            Fichas, inventário, anotações, conteúdo das evidências e preparação
            dos mapas serão preservados.
          </p>
          {issue && (
            <p className="field-error" role="alert">
              {issue}
            </p>
          )}
          <div className="actions">
            <Button disabled={busy} onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => {
                setBusy(true);
                setIssue("");
                void update(
                  campaign.id,
                  resetProgress,
                  "Progresso da campanha resetado.",
                )
                  .then(() => {
                    const slide = readSlide();
                    if (
                      useWorkspace.getState().selected === campaign.id ||
                      ("campaignId" in slide &&
                        slide.campaignId === campaign.id)
                    )
                      publish({ kind: "black" });
                    setOpen(false);
                  })
                  .catch(() =>
                    setIssue("Não foi possível restaurar a campanha."),
                  )
                  .finally(() => setBusy(false));
              }}
            >
              Confirmar reset
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
