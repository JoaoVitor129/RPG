import { useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CalendarDays, MonitorUp, Plus, Trash2 } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { matches, TextSelect } from "../../components/shared/forms";
import { makeId, type Campaign } from "../../domain/campaign";
import {
  noteTitle,
  orderedSessions,
  periods,
  sceneSchema,
  sceneStatuses,
  sessionSchema,
  timelineStatuses,
  type Scene,
  type Session,
} from "../../domain/narrative";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import { EvidenceMedia } from "../evidence/media";
import { publish } from "../presentation/channel";
import {
  CampaignRequired,
  DataRows,
  DeleteDialog,
  EditButton,
  Fields,
  ModuleHeading,
  NoRecords,
  SearchField,
} from "../sheets/shared";
import { putById } from "../sheets/changes";
import { SceneEditor, SessionEditor } from "./SessionEditors";

export function SessionsPage() {
  const campaign = useCampaign();
  return campaign ? (
    <Sessions key={campaign.id} campaign={campaign} />
  ) : (
    <div className="page-stack">
      <ModuleHeading title="Sessões" label="Central" icon={CalendarDays} />
      <CampaignRequired />
    </div>
  );
}
function Sessions({ campaign }: { campaign: Campaign }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [editor, setEditor] = useState<{ value: Session; existing: boolean }>();
  const [deleting, setDeleting] = useState<Session>();
  const { update } = useWorkspace();
  const sessions = orderedSessions(campaign.sessions);
  const filtered = sessions.filter((item) =>
    matches(query, item.title, item.summary, String(item.number)),
  );
  const session =
    filtered.find((item) => item.id === selected) ??
    filtered.find((item) => item.id === campaign.activeSession) ??
    filtered[0];
  const create = () =>
    setEditor({
      existing: false,
      value: sessionSchema.parse({
        id: makeId(),
        number: (sessions.at(-1)?.number ?? 0) + 1,
        title: "Nova sessão",
      }),
    });

  return (
    <div className="page-stack">
      <ModuleHeading
        title="Sessões"
        label="Central"
        icon={CalendarDays}
        action="Nova sessão"
        add={create}
      />
      <SearchField label="Buscar sessões" value={query} change={setQuery} />
      <div className="narrative-grid notebook-grid">
        <section className="panel panel-section">
          <header className="section-head">
            <h2>Sessões da campanha</h2>
          </header>
          <ol className="record-list notebook-list">
            {filtered.map((item) => (
              <li key={item.id}>
                <button
                  aria-pressed={session?.id === item.id}
                  onClick={() => setSelected(item.id)}
                >
                  <span className="session-index">
                    {String(item.number).padStart(2, "0")}
                  </span>
                  <span>{item.title}</span>
                </button>
                {item.id === campaign.activeSession && (
                  <small>Sessão ativa</small>
                )}
              </li>
            ))}
          </ol>
          {!filtered.length && (
            <p className="muted">Nenhuma sessão encontrada.</p>
          )}
        </section>
        {session ? (
          <SessionDetail
            key={session.id}
            campaign={campaign}
            session={session}
            edit={() => setEditor({ value: session, existing: true })}
            remove={() => setDeleting(session)}
          />
        ) : (
          <NoRecords text="Nenhuma sessão selecionada." />
        )}
      </div>
      {editor && (
        <SessionEditor
          session={editor.value}
          existing={editor.existing}
          campaign={campaign}
          close={() => setEditor(undefined)}
          save={async (entry) => {
            await update(
              campaign.id,
              (current) => {
                if (
                  current.sessions.some(
                    (item) =>
                      item.number === entry.number && item.id !== entry.id,
                  )
                )
                  throw new Error("Outra sessão já usa este número.");
                const saved = {
                  ...entry,
                  scenes:
                    current.sessions.find((item) => item.id === entry.id)
                      ?.scenes ?? entry.scenes,
                };
                return {
                  sessions: putById(current.sessions, saved, editor.existing),
                  activeSession:
                    current.sessions.length === 0
                      ? saved.id
                      : current.activeSession,
                };
              },
              "Sessão salva.",
            );
            setQuery("");
            setSelected(entry.id);
          }}
        />
      )}
      {deleting && (
        <DeleteDialog
          name={deleting.title}
          close={() => setDeleting(undefined)}
          remove={() =>
            update(
              campaign.id,
              (current) => removeSession(current, deleting.id),
              "Sessão excluída.",
            )
          }
        />
      )}
    </div>
  );
}

function removeSession(campaign: Campaign, id: string): Partial<Campaign> {
  const sessions = campaign.sessions.filter((item) => item.id !== id);
  return {
    sessions,
    activeSession:
      campaign.activeSession === id
        ? (orderedSessions(sessions)[0]?.id ?? null)
        : campaign.activeSession,
    npcs: campaign.npcs.map((item) => ({
      ...item,
      sessionIds: item.sessionIds.filter((value) => value !== id),
    })),
    evidence: campaign.evidence.map((item) =>
      item.sessionId === id ? { ...item, sessionId: null } : item,
    ),
    timeline: campaign.timeline.map((item) =>
      item.sessionId === id ? { ...item, sessionId: null } : item,
    ),
    notes: campaign.notes.map((item) => ({
      ...item,
      links: {
        ...item.links,
        sessionIds: item.links.sessionIds.filter((value) => value !== id),
      },
    })),
    rolls: campaign.rolls.map((item) =>
      item.sessionId === id ? { ...item, sessionId: null } : item,
    ),
    combats: campaign.combats.map((combat) =>
      combat.sessionId === id
        ? {
            ...combat,
            sessionId: null,
            log: combat.log.map((item) =>
              item.roll?.sessionId === id
                ? { ...item, roll: { ...item.roll, sessionId: null } }
                : item,
            ),
          }
        : combat,
    ),
    eventTables: campaign.eventTables.map((table) => ({
      ...table,
      history: table.history.map((item) =>
        item.sessionId === id ? { ...item, sessionId: null } : item,
      ),
    })),
  };
}

function SessionDetail({
  campaign,
  session,
  edit,
  remove,
}: {
  campaign: Campaign;
  session: Session;
  edit: () => void;
  remove: () => void;
}) {
  const [editing, setEditing] = useState<{ value: Scene; existing: boolean }>();
  const [deleting, setDeleting] = useState<Scene>();
  const [reading, setReading] = useState<{
    title: string;
    body: string;
    scene?: Scene;
  }>();
  const { update, feedback } = useWorkspace();
  const active = session.id === campaign.activeSession;
  const updateScenes = (change: (scenes: Scene[]) => Scene[], notice: string) =>
    update(
      campaign.id,
      (current) => {
        if (!current.sessions.some((item) => item.id === session.id))
          throw new Error("A sessão já foi removida.");
        return {
          sessions: current.sessions.map((item) =>
            item.id === session.id
              ? { ...item, scenes: change(item.scenes) }
              : item,
          ),
        };
      },
      notice,
    );
  const dates = campaign.timeline.filter(
    (item) => item.sessionId === session.id,
  );
  const notes = campaign.notes.filter((item) =>
    item.links.sessionIds.includes(session.id),
  );
  const date = session.date
    ? new Date(session.date + "T12:00:00").toLocaleDateString("pt-BR")
    : null;
  return (
    <section className="panel panel-section session-detail">
      <header className="sheet-header">
        <div className="sheet-heading">
          <p className="eyebrow">
            Sessão {String(session.number).padStart(2, "0")}
            {date && " · " + date}
          </p>
          <h2>{session.title}</h2>
        </div>
        <div className="actions">
          <EditButton name={session.title} onClick={edit} />
          <Button
            size="icon"
            variant="ghost"
            aria-label={"Excluir " + session.title}
            onClick={remove}
          >
            <Trash2 size={15} />
          </Button>
        </div>
      </header>
      {session.summary && (
        <p className="sheet-description">{session.summary}</p>
      )}
      <div className="actions">
        <Button
          variant={active ? "secondary" : "primary"}
          disabled={active}
          onClick={() =>
            safe(
              update(
                campaign.id,
                () => ({ activeSession: session.id }),
                "Sessão ativada.",
              ),
            )
          }
        >
          {active ? "Sessão ativa" : "Ativar sessão"}
        </Button>
        {session.introduction && (
          <Button
            onClick={() =>
              setReading({ title: session.title, body: session.introduction })
            }
          >
            <BookOpen size={15} /> Ler introdução
          </Button>
        )}
      </div>
      {!!session.objectives.length && (
        <ul className="record-list objectives">
          {session.objectives.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ul>
      )}
      <Fields title="Planejamento e anotações">
        <DataRows
          rows={[
            [
              "NPCs",
              campaign.npcs
                .filter(
                  (item) =>
                    session.npcIds.includes(item.id) ||
                    item.sessionIds.includes(session.id),
                )
                .map((item) => item.name)
                .join(", "),
            ],
            [
              "Locais",
              campaign.locations
                .filter((item) => session.locationIds.includes(item.id))
                .map((item) => item.name)
                .join(", "),
            ],
            [
              "Evidências",
              campaign.evidence
                .filter(
                  (item) =>
                    session.evidenceIds.includes(item.id) ||
                    item.sessionId === session.id,
                )
                .map((item) => item.title)
                .join(", "),
            ],
            ["Eventos programados", session.scheduledEvents],
            ["Combates previstos", session.plannedCombats],
            ["Anotações do mestre", session.masterNotes],
            ["Resumo pós-sessão", session.recap],
          ]}
        />
        {!!dates.length && (
          <ul className="record-list">
            {dates.map((item) => (
              <li key={item.id}>
                Dia {item.day} ·{" "}
                {item.period === null ? "Dia inteiro" : periods[item.period]} ·{" "}
                {item.title} · {timelineStatuses[item.status]}
              </li>
            ))}
          </ul>
        )}
        {!!notes.length && (
          <ul className="record-list">
            {notes.map((note) => (
              <li key={note.id}>
                <Link
                  className="record-note-link"
                  to={"/anotacoes?note=" + encodeURIComponent(note.id)}
                >
                  {noteTitle(note)}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Fields>
      <header className="section-head">
        <h2>Cenas</h2>
        <Button
          onClick={() =>
            setEditing({
              value: sceneSchema.parse({ id: makeId(), title: "Nova cena" }),
              existing: false,
            })
          }
        >
          <Plus size={15} /> Nova cena
        </Button>
      </header>
      <div className="session-scenes">
        {session.scenes.map((scene) => (
          <article className="scene-record" key={scene.id}>
            <div className="sheet-header">
              <div className="sheet-heading">
                <p className="eyebrow">{sceneStatuses[scene.status]}</p>
                <h3>{scene.title}</h3>
              </div>
              <Button
                size="icon"
                aria-label={"Excluir " + scene.title}
                variant="ghost"
                onClick={() => setDeleting(scene)}
              >
                <Trash2 size={15} />
              </Button>
            </div>
            <DataRows
              rows={[
                ["Mestre", scene.master],
                [
                  "NPCs",
                  campaign.npcs
                    .filter((item) => scene.npcIds.includes(item.id))
                    .map((item) => item.name)
                    .join(", "),
                ],
                [
                  "Pistas",
                  campaign.evidence
                    .filter((item) => scene.evidenceIds.includes(item.id))
                    .map((item) => item.title)
                    .join(", "),
                ],
              ]}
            />
            {scene.tests.length > 0 && (
              <Fields title="Testes sugeridos">
                <ul className="record-list">
                  {scene.tests.map((test) => (
                    <li key={test.id}>
                      <strong>
                        {test.name}
                        {test.difficulty !== null && " · DT " + test.difficulty}
                      </strong>
                      <DataRows
                        rows={[
                          ["Sucesso", test.success],
                          ["Falha", test.failure],
                        ]}
                      />
                    </li>
                  ))}
                </ul>
              </Fields>
            )}
            <div className="filter-bar">
              <TextSelect
                label={"Estado da cena " + scene.title}
                value={scene.status}
                onChange={(event) => {
                  const status = event.target.value as Scene["status"];
                  safe(
                    updateScenes(
                      (items) =>
                        items.map((item) =>
                          item.id === scene.id ? { ...item, status } : item,
                        ),
                      "Estado da cena atualizado.",
                    ),
                  );
                }}
              >
                {Object.entries(sceneStatuses).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </TextSelect>
              <EditButton
                name={scene.title}
                onClick={() => setEditing({ value: scene, existing: true })}
              />
              {(scene.readAloud || scene.image || scene.soundtrack) && (
                <Button
                  onClick={() =>
                    setReading({
                      title: scene.title,
                      body: scene.readAloud,
                      scene,
                    })
                  }
                >
                  <BookOpen size={15} /> Ler cena
                </Button>
              )}
            </div>
          </article>
        ))}
      </div>
      {!session.scenes.length && (
        <p className="muted">Nenhuma cena nesta sessão.</p>
      )}
      {editing && (
        <SceneEditor
          scene={editing.value}
          existing={editing.existing}
          campaign={campaign}
          close={() => setEditing(undefined)}
          save={(value) =>
            updateScenes(
              (items) => putById(items, value, editing.existing),
              "Cena salva.",
            )
          }
        />
      )}
      {deleting && (
        <DeleteDialog
          name={deleting.title}
          close={() => setDeleting(undefined)}
          remove={() =>
            updateScenes(
              (items) => items.filter((item) => item.id !== deleting.id),
              "Cena excluída.",
            )
          }
        />
      )}
      {reading && (
        <Dialog title={reading.title} close={() => setReading(undefined)}>
          {reading.body && <p className="evidence-text">{reading.body}</p>}
          {reading.scene &&
            (reading.scene.image || reading.scene.soundtrack) && (
              <EvidenceMedia
                image={reading.scene.image}
                document={reading.scene.soundtrack}
                title={reading.title}
              />
            )}
          {reading.body && (
            <Button
              onClick={() => {
                publish({
                  kind: "narration",
                  title: reading.title,
                  body: reading.body,
                });
                feedback("Texto enviado à apresentação.");
              }}
            >
              <MonitorUp size={15} /> Apresentar texto
            </Button>
          )}
        </Dialog>
      )}
    </section>
  );
}
