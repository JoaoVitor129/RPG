import { unlinkNarrativeRecord } from "../../domain/narrativeLinks";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Check,
  Eye,
  EyeOff,
  FileText,
  Fingerprint,
  MonitorUp,
  Network,
  MapPin,
  Printer,
  Trash2,
} from "lucide-react";
import { matches, TextSelect } from "../../components/shared/forms";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { makeId, type Campaign } from "../../domain/campaign";
import { evidenceSchema, type Evidence } from "../../domain/evidence";
import { boardNodeSchema } from "../../domain/investigation";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import { clearEvidenceSlide, publishEvidence } from "../presentation/channel";
import { putById } from "../sheets/changes";
import {
  CampaignRequired,
  DataRows,
  DeleteDialog,
  EditButton,
  Fields,
  ModuleHeading,
  NoRecords,
  Portrait,
  SearchField,
} from "../sheets/shared";
import { EvidenceEditor } from "./EvidenceEditor";
import { EvidenceMedia } from "./media";

export function EvidencePage() {
  const campaign = useCampaign();
  return campaign ? (
    <EvidenceArchive key={campaign.id} campaign={campaign} />
  ) : (
    <div className="page-stack">
      <ModuleHeading title="Evidências" label="Operações" icon={Fingerprint} />
      <CampaignRequired />
    </div>
  );
}
function EvidenceArchive({ campaign }: { campaign: Campaign }) {
  const [params, setParams] = useSearchParams();
  const focus = params.get("evidence");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [session, setSession] = useState("");
  const [editor, setEditor] = useState<{
    record: Evidence;
    existing: boolean;
  }>();
  const [deleting, setDeleting] = useState<Evidence>();
  const [preview, setPreview] = useState<Evidence>();
  const [sending, setSending] = useState(false);
  const { update, feedback } = useWorkspace();
  const rows = campaign.evidence.filter(
    (record) =>
      (!focus || record.id === focus) &&
      matches(
        query,
        record.title,
        record.publicText,
        record.secret,
        record.notes,
      ) &&
      (!type || record.type === type) &&
      (!session || record.sessionId === session) &&
      (!status ||
        status ===
          (record.revealed
            ? "revealed"
            : record.discovered
              ? "found"
              : "pending")),
  );
  async function show(record: Evidence) {
    setSending(true);
    try {
      await publishEvidence(campaign.id, record.id);
      feedback("Evidência enviada à apresentação.");
    } catch (error) {
      feedback(
        error instanceof Error
          ? error.message
          : "Não foi possível apresentar a evidência.",
      );
    } finally {
      setSending(false);
    }
  }
  const toggle = (record: Evidence) =>
    safe(
      update(
        campaign.id,
        (current) => ({
          evidence: current.evidence.map((item) =>
            item.id === record.id
              ? { ...item, revealed: !item.revealed, discovered: true }
              : item,
          ),
        }),
        record.revealed ? "Evidência ocultada." : "Evidência revelada.",
      ).then(() => {
        if (record.revealed) clearEvidenceSlide(campaign.id, record.id);
      }),
    );
  return (
    <div className="page-stack">
      <ModuleHeading
        title="Evidências"
        label="Operações"
        icon={Fingerprint}
        action="Nova evidência"
        add={() =>
          setEditor({
            existing: false,
            record: evidenceSchema.parse({
              id: makeId(),
              title: "Nova evidência",
              type: "Documento",
              publicText: "",
              secret: "",
              revealed: false,
              sessionId: campaign.activeSession,
            }),
          })
        }
      />
      <div className="filter-bar">
        <SearchField
          label="Buscar evidências"
          value={query}
          change={setQuery}
        />
        <TextSelect
          label="Tipo"
          value={type}
          onChange={(event) => setType(event.target.value)}
        >
          <option value="">Todos os tipos</option>
          {[...new Set(campaign.evidence.map((record) => record.type))].map(
            (item) => (
              <option key={item}>{item}</option>
            ),
          )}
        </TextSelect>
        {focus && (
          <Button onClick={() => setParams({})}>Ver todas as evidências</Button>
        )}
        <TextSelect
          label="Estado"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">Todos os estados</option>
          <option value="pending">Pendentes</option>
          <option value="found">Descobertas e ocultas</option>
          <option value="revealed">Reveladas</option>
        </TextSelect>
        <TextSelect
          label="Sessão"
          value={session}
          onChange={(event) => setSession(event.target.value)}
        >
          <option value="">Todas as sessões</option>
          {campaign.sessions.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </TextSelect>
      </div>
      <div className="sheet-list">
        {rows.map((record) => (
          <article
            key={record.id}
            className="panel panel-section sheet-card evidence-card"
          >
            <header className="sheet-header">
              <Portrait
                image={record.image}
                name={record.title}
                fallback={FileText}
              />
              <div className="sheet-heading">
                <p className="eyebrow">
                  {record.type} ·{" "}
                  {record.revealed
                    ? "Revelada"
                    : record.discovered
                      ? "Descoberta"
                      : "Pendente"}
                </p>
                <h2>{record.title}</h2>
              </div>
              <div className="actions">
                <EditButton
                  name={record.title}
                  onClick={() => setEditor({ record, existing: true })}
                />
                <Button
                  size="icon"
                  variant="ghost"
                  title="Excluir"
                  aria-label={"Excluir " + record.title}
                  onClick={() => setDeleting(record)}
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            </header>
            {record.publicText && (
              <p className="sheet-description evidence-text">
                {record.publicText}
              </p>
            )}
            <DataRows
              rows={[
                ["Onde encontrar · Mestre", record.discovery],
                [
                  "Local",
                  campaign.locations.find(
                    (item) => item.id === record.locationId,
                  )?.name,
                ],
                [
                  "Sessão",
                  campaign.sessions.find((item) => item.id === record.sessionId)
                    ?.title,
                ],
              ]}
            />
            <Fields title="Informações secretas">
              <DataRows
                rows={[
                  ["Segredos", record.secret],
                  ["Complementos", record.notes],
                  [
                    "NPC",
                    campaign.npcs.find((item) => item.id === record.npcId)
                      ?.name,
                  ],
                  ["Teste sugerido", record.suggestedTest],
                  ["DT sugerida", record.difficulty],
                  [
                    "Revelações",
                    campaign.revelations
                      .filter((item) => item.sources.includes(record.id))
                      .map((item) => item.title)
                      .join(", "),
                  ],
                  ["Anexo", record.document?.name],
                ]}
              />
              {!record.shareMedia && (record.document || record.image) && (
                <EvidenceMedia
                  image={record.image}
                  document={record.document}
                  title={record.title}
                />
              )}
            </Fields>
            <div className="actions">
              {!record.discovered && (
                <Button
                  onClick={() =>
                    safe(
                      update(
                        campaign.id,
                        (current) => ({
                          evidence: current.evidence.map((item) =>
                            item.id === record.id
                              ? { ...item, discovered: true }
                              : item,
                          ),
                        }),
                        "Descoberta registrada.",
                      ),
                    )
                  }
                >
                  <Check size={15} /> Descobrir
                </Button>
              )}
              <Button onClick={() => toggle(record)}>
                {record.revealed ? <EyeOff size={15} /> : <Eye size={15} />}{" "}
                {record.revealed ? "Ocultar" : "Revelar"}
              </Button>
              <Button
                disabled={!record.revealed || sending}
                onClick={() => void show(record)}
              >
                <MonitorUp size={15} /> Exibir
              </Button>
              <Button onClick={() => setPreview(record)}>Ampliar</Button>
              <EvidenceLinks record={record} campaign={campaign} />
            </div>
          </article>
        ))}
      </div>
      {!rows.length && <NoRecords text="Nenhuma evidência neste filtro." />}
      {preview && (
        <Dialog title={preview.title} close={() => setPreview(undefined)}>
          <p className="evidence-text">{preview.publicText}</p>
          {preview.shareMedia && (
            <EvidenceMedia
              image={preview.image}
              document={preview.document}
              title={preview.title}
            />
          )}
          <Button className="print-button" onClick={() => window.print()}>
            <Printer size={16} /> Imprimir
          </Button>
        </Dialog>
      )}
      {editor && (
        <EvidenceEditor
          campaign={campaign}
          evidence={editor.record}
          existing={editor.existing}
          close={() => setEditor(undefined)}
          save={async (evidence, revelations) => {
            await update(
              campaign.id,
              (current) => ({
                evidence: putById(current.evidence, evidence, editor.existing),
                revelations: current.revelations.map((item, index) => {
                  const sources = item.sources.filter(
                    (source) => source !== evidence.id,
                  );
                  return {
                    ...item,
                    sources: revelations.includes(String(index))
                      ? [...sources, evidence.id]
                      : sources,
                  };
                }),
              }),
              "Evidência salva.",
            );
            clearEvidenceSlide(campaign.id, evidence.id);
          }}
        />
      )}
      {deleting && (
        <DeleteDialog
          name={deleting.title}
          close={() => setDeleting(undefined)}
          remove={async () => {
            await update(
              campaign.id,
              (current) => ({
                ...unlinkNarrativeRecord(current, "evidenceIds", deleting.id),
                evidence: current.evidence.filter(
                  (item) => item.id !== deleting.id,
                ),
                revelations: current.revelations.map((item) => ({
                  ...item,
                  sources: item.sources.filter((id) => id !== deleting.id),
                })),
                npcs: current.npcs.map((npc) => ({
                  ...npc,
                  evidenceIds: npc.evidenceIds.filter(
                    (id) => id !== deleting.id,
                  ),
                })),
              }),
              "Evidência excluída.",
            );
            clearEvidenceSlide(campaign.id, deleting.id);
          }}
        />
      )}
    </div>
  );
}

function EvidenceLinks({
  record,
  campaign,
}: {
  record: Evidence;
  campaign: Campaign;
}) {
  const update = useWorkspace((state) => state.update);
  const linked = campaign.board.nodes.find(
    (item) => item.source?.kind === "evidence" && item.source.id === record.id,
  );
  const hasMap =
    record.locationId &&
    campaign.maps.some((map) =>
      map.markers.some((marker) => marker.locationId === record.locationId),
    );
  return (
    <>
      {hasMap && (
        <Button asChild>
          <Link to={"/mapas?local=" + encodeURIComponent(record.locationId!)}>
            <MapPin size={15} /> Ver no mapa
          </Link>
        </Button>
      )}
      {linked ? (
        <Button asChild>
          <Link to={"/investigacao?node=" + encodeURIComponent(linked.id)}>
            <Network size={15} /> Ver no quadro
          </Link>
        </Button>
      ) : (
        <Button
          onClick={() =>
            safe(
              update(
                campaign.id,
                (current) => {
                  const item = current.evidence.find(
                    (value) => value.id === record.id,
                  );
                  if (
                    !item ||
                    current.board.nodes.some(
                      (node) =>
                        node.source?.kind === "evidence" &&
                        node.source.id === item.id,
                    )
                  )
                    return {};
                  const position = current.board.nodes.length % 40;
                  const node = boardNodeSchema.parse({
                    id: makeId(),
                    title: item.title,
                    kind:
                      item.type === "Objeto" || item.type === "Símbolo"
                        ? "object"
                        : "document",
                    x: 72 + (position % 5) * 260,
                    y: 120 + Math.floor(position / 5) * 126,
                    source: { kind: "evidence", id: item.id },
                    publicText: item.publicText,
                  });
                  return {
                    board: {
                      ...current.board,
                      nodes: [...current.board.nodes, node],
                    },
                  };
                },
                "Evidência adicionada ao quadro.",
              ),
            )
          }
        >
          <Network size={15} /> Adicionar ao quadro
        </Button>
      )}
    </>
  );
}
