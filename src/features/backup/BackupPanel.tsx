import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { useWorkspace } from "../../stores/workspace";
import { exportBackup, readBackup, restoreBackup } from "./backup";

export function BackupPanel() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [candidate, setCandidate] = useState<ReturnType<typeof readBackup>>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { feedback, load, select } = useWorkspace();
  async function download() {
    setBusy(true);
    setError("");
    try {
      const blob = new Blob([await exportBackup()], {
        type: "application/json",
      });
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download =
        "ordo-backup-" + new Date().toISOString().slice(0, 10) + ".json";
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(href), 10_000);
      feedback("Backup criado.");
    } catch {
      setError("Não foi possível gerar o backup.");
    } finally {
      setBusy(false);
    }
  }
  async function restore() {
    if (!candidate) return;
    setBusy(true);
    setError("");
    try {
      const result = await restoreBackup(candidate);
      const wasActive = useWorkspace.getState().selected;
      await load();
      if (
        !wasActive &&
        result.active &&
        useWorkspace
          .getState()
          .campaigns.some(
            (c) => c.id === result.active && c.status === "active",
          )
      )
        select(result.active);
      feedback(
        result.count
          ? result.count + " campanha(s) restaurada(s)."
          : "Todas as campanhas deste backup já estão no aparelho.",
      );
      setCandidate(undefined);
    } catch {
      setError("Não foi possível restaurar o backup.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel panel-section">
      <header className="section-head">
        <h2>Backup de todas as campanhas</h2>
      </header>
      <p className="muted">
        Inclui campanhas arquivadas, configurações, progresso, imagens e anexos.
      </p>
      <div className="actions">
        <Button
          variant="primary"
          disabled={busy}
          onClick={() => void download()}
        >
          <Download size={16} /> Baixar backup
        </Button>
        <Button disabled={busy} onClick={() => fileInput.current?.click()}>
          <Upload size={16} /> Restaurar backup
        </Button>
        <input
          ref={fileInput}
          hidden
          type="file"
          accept=".json,application/json"
          aria-label="Arquivo de backup"
          onChange={async (event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!file) return;
            setError("");
            setBusy(true);
            try {
              setCandidate(readBackup(await file.text()));
            } catch {
              setError(
                "Arquivo inválido. Selecione um backup completo do Ordo.",
              );
            } finally {
              setBusy(false);
            }
          }}
        />
      </div>
      {error && !candidate && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      {candidate && (
        <Dialog
          title="Restaurar backup"
          close={() => {
            if (!busy) setCandidate(undefined);
          }}
        >
          <p>
            Este arquivo contém {candidate.campaigns.length} campanha(s).
            Campanhas diferentes com o mesmo ID serão restauradas como cópias.
            Campanhas idênticas serão ignoradas.
          </p>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            <Button disabled={busy} onClick={() => setCandidate(undefined)}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              disabled={busy}
              onClick={() => void restore()}
            >
              Confirmar restauração
            </Button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
