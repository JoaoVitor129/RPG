import { useRef, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Copy,
  Download,
  ImageOff,
  LibraryBig,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import {
  parseCampaign,
  serializeCampaign,
  type Campaign,
} from "../../domain/campaign";
import { upgradeLegacyCampaign } from "../../infrastructure/migrations";
import { copyCampaign, newCampaign } from "../../infrastructure/database";
import { safe, useWorkspace } from "../../stores/workspace";
import { coverUrl, portableCover, readCover } from "./cover";
import { ResetCampaign } from "./ResetCampaign";

type EditorState = { campaign?: Campaign };
export async function downloadCampaign(campaign: Campaign) {
  let cover: Campaign["cover"];
  try {
    cover = await portableCover(campaign.cover);
  } catch {
    useWorkspace
      .getState()
      .feedback("Não foi possível incluir a capa no arquivo.");
    return;
  }
  const url = URL.createObjectURL(
    new Blob([serializeCampaign({ ...campaign, cover })], {
      type: "application/json",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download =
    (campaign.name.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase() ||
      "campanha") + ".ordo.json";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function Campaigns() {
  const { campaigns, selected, select, save, update, remove } = useWorkspace();
  const [editor, setEditor] = useState<EditorState>();
  const [deleteTarget, setDeleteTarget] = useState<Campaign>();
  const [inspect, setInspect] = useState<Campaign>();
  const [importError, setImportError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div>
          <p className="eyebrow">
            <LibraryBig size={15} /> Arquivo
          </p>
          <h1>Campanhas</h1>
        </div>
        <div className="actions">
          <Button onClick={() => input.current?.click()}>
            <Upload size={16} /> Importar
          </Button>
          <Button variant="primary" onClick={() => setEditor({})}>
            <Plus size={17} /> Nova campanha
          </Button>
        </div>
      </header>
      <input
        hidden
        ref={input}
        type="file"
        accept=".json,application/json"
        onChange={async (event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (!file) return;
          setImportError("");
          try {
            const original = parseCampaign(
              await file.text(),
              upgradeLegacyCampaign,
            );
            await save({ ...copyCampaign(original), status: original.status });
          } catch {
            setImportError(
              "Não foi possível importar. Selecione um arquivo .ordo.json válido.",
            );
          }
        }}
      />
      {importError && (
        <p className="field-error" role="alert">
          {importError}
        </p>
      )}
      {!campaigns.length && (
        <p className="empty">
          Crie uma campanha vazia ou use o modelo de Santa Aurora.
        </p>
      )}
      <div className="campaign-list">
        {campaigns.map((campaign) => {
          const url = coverUrl(campaign.cover);
          return (
            <article key={campaign.id} className="campaign-record panel">
              <button
                className="campaign-thumbnail"
                disabled={!url}
                aria-label={"Ampliar capa de " + campaign.name}
                onClick={() => setInspect(campaign)}
              >
                {url ? <img src={url} alt="" /> : <ImageOff size={24} />}
              </button>
              <div className="campaign-info">
                <p className="eyebrow">
                  {campaign.status === "archived"
                    ? "Arquivada"
                    : campaign.id === selected
                      ? "Em mesa"
                      : campaign.system}
                </p>
                <h2>{campaign.name}</h2>
                <p>
                  {campaign.description || campaign.region || "Sem descrição."}
                </p>
              </div>
              <div className="campaign-tools actions">
                {campaign.status === "active" && campaign.id !== selected && (
                  <Button onClick={() => select(campaign.id)}>Ativar</Button>
                )}
                <Button
                  size="icon"
                  aria-label={"Editar " + campaign.name}
                  title="Editar"
                  onClick={() => setEditor({ campaign })}
                >
                  <Pencil size={16} />
                </Button>
                <Button
                  size="icon"
                  aria-label={"Duplicar " + campaign.name}
                  title="Duplicar"
                  onClick={() =>
                    safe(
                      save(copyCampaign(campaign, campaign.name + " (cópia)")),
                    )
                  }
                >
                  <Copy size={16} />
                </Button>
                <Button
                  size="icon"
                  aria-label={"Exportar " + campaign.name}
                  title="Exportar"
                  onClick={() => downloadCampaign(campaign)}
                >
                  <Download size={16} />
                </Button>
                <Button
                  size="icon"
                  aria-label={
                    (campaign.status === "active"
                      ? "Arquivar "
                      : "Restaurar ") + campaign.name
                  }
                  title={
                    campaign.status === "active" ? "Arquivar" : "Restaurar"
                  }
                  onClick={() =>
                    safe(
                      update(
                        campaign.id,
                        (current) => ({
                          status:
                            current.status === "active" ? "archived" : "active",
                        }),
                        "Status atualizado.",
                      ),
                    )
                  }
                >
                  {campaign.status === "active" ? (
                    <Archive size={16} />
                  ) : (
                    <ArchiveRestore size={16} />
                  )}
                </Button>
                <ResetCampaign campaign={campaign} iconOnly />
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={"Excluir " + campaign.name}
                  title="Excluir"
                  onClick={() => setDeleteTarget(campaign)}
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            </article>
          );
        })}
      </div>
      {editor && (
        <CampaignEditor
          campaign={editor.campaign}
          close={() => setEditor(undefined)}
        />
      )}
      {deleteTarget && (
        <Dialog
          title="Excluir campanha"
          close={() => setDeleteTarget(undefined)}
        >
          <p>
            Excluir {deleteTarget.name} e todos os dados vinculados deste
            dispositivo?
          </p>
          <div className="actions">
            <Button onClick={() => setDeleteTarget(undefined)}>Cancelar</Button>
            <Button
              variant="danger"
              onClick={() =>
                safe(
                  remove(deleteTarget.id).then(() =>
                    setDeleteTarget(undefined),
                  ),
                )
              }
            >
              Confirmar exclusão
            </Button>
          </div>
        </Dialog>
      )}
      {inspect && (
        <Dialog title={inspect.name} close={() => setInspect(undefined)}>
          <img
            className="expanded-cover"
            src={coverUrl(inspect.cover) ?? undefined}
            alt={"Capa de " + inspect.name}
          />
        </Dialog>
      )}
    </div>
  );
}

function CampaignEditor({
  campaign,
  close,
}: {
  campaign?: Campaign;
  close: () => void;
}) {
  const { update, save } = useWorkspace();
  const [template, setTemplate] = useState<"empty" | "harvest">("empty");
  const [draft, setDraft] = useState(() => ({
    name: campaign?.name ?? "",
    region: campaign?.region ?? "",
    system: campaign?.system ?? "Ordem Paranormal",
    description: campaign?.description ?? "",
    publicStory: campaign?.publicStory ?? "",
    secretStory: campaign?.secretStory ?? "",
    referenceVd: campaign?.referenceVd ?? 0,
    cycle: campaign?.cycle ?? 7,
    cover: campaign?.cover ?? null,
  }));
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState("");
  const change = <K extends keyof typeof draft>(
    key: K,
    value: (typeof draft)[K],
  ) => setDraft((current) => ({ ...current, [key]: value }));

  return (
    <Dialog
      title={campaign ? "Editar campanha" : "Nova campanha"}
      close={close}
    >
      <form
        className="stack"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!draft.name.trim()) {
            setIssue("Informe o nome da campanha.");
            return;
          }
          setBusy(true);
          setIssue("");
          try {
            if (campaign)
              await update(
                campaign.id,
                (current) => ({
                  ...draft,
                  day: Math.min(current.day, draft.cycle),
                }),
                "Campanha atualizada.",
              );
            else {
              const base = newCampaign(template, draft.name);
              await save(template === "harvest" ? base : { ...base, ...draft });
            }
            close();
          } catch (error) {
            setIssue(
              error instanceof Error ? error.message : "Falha ao salvar.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Nome
          <input
            required
            maxLength={120}
            value={draft.name}
            onChange={(event) => change("name", event.target.value)}
            autoFocus
          />
        </label>
        {!campaign && (
          <label>
            Modelo
            <select
              value={template}
              onChange={(event) =>
                setTemplate(
                  event.target.value === "harvest" ? "harvest" : "empty",
                )
              }
            >
              <option value="empty">Campanha vazia</option>
              <option value="harvest">A Última Colheita</option>
            </select>
          </label>
        )}
        {template === "empty" && (
          <>
            <div className="form-grid">
              <label>
                Sistema
                <input
                  value={draft.system}
                  onChange={(event) => change("system", event.target.value)}
                />
              </label>
              <label>
                Localidade
                <input
                  value={draft.region}
                  onChange={(event) => change("region", event.target.value)}
                />
              </label>
            </div>
            <label>
              Descrição
              <textarea
                rows={2}
                value={draft.description}
                onChange={(event) => change("description", event.target.value)}
              />
            </label>
            <label>
              História pública
              <textarea
                rows={2}
                value={draft.publicStory}
                onChange={(event) => change("publicStory", event.target.value)}
              />
            </label>
            <label>
              História secreta
              <textarea
                rows={2}
                value={draft.secretStory}
                onChange={(event) => change("secretStory", event.target.value)}
              />
            </label>
            <div className="form-grid">
              <label>
                VD de referência
                <input
                  type="number"
                  min={0}
                  required
                  value={draft.referenceVd}
                  onChange={(event) =>
                    change("referenceVd", Number(event.target.value))
                  }
                />
              </label>
              <label>
                Dias do ciclo
                <input
                  type="number"
                  min={1}
                  required
                  value={draft.cycle}
                  onChange={(event) =>
                    change("cycle", Number(event.target.value))
                  }
                />
              </label>
            </div>
            <label>
              Capa da campanha
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={busy}
                onChange={async (event) => {
                  const file = event.currentTarget.files?.[0];
                  if (!file) return;
                  setBusy(true);
                  setIssue("");
                  try {
                    change("cover", await readCover(file));
                  } catch (error) {
                    setIssue(
                      error instanceof Error
                        ? error.message
                        : "Imagem inválida.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </label>
            {draft.cover && (
              <div className="actions">
                <img
                  className="cover-preview"
                  src={coverUrl(draft.cover) ?? undefined}
                  alt="Prévia da capa"
                />
                <Button onClick={() => change("cover", null)}>
                  Remover capa
                </Button>
              </div>
            )}
          </>
        )}
        {issue && (
          <p className="field-error" role="alert">
            {issue}
          </p>
        )}
        <div className="actions">
          <Button onClick={close}>Cancelar</Button>
          <Button variant="primary" type="submit" disabled={busy}>
            Salvar campanha
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
