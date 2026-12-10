import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { NotebookPen, Star, Trash2 } from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Dialog } from "../../components/ui/dialog";
import { Button } from "../../components/ui/button";
import {
  Check,
  EditForm,
  field,
  LinkOptions,
  matches,
  TextField,
  TextSelect,
} from "../../components/shared/forms";
import type { Campaign } from "../../domain/campaign";
import {
  noteLinkKeys,
  noteLinksSchema,
  noteTitle,
  type Note,
  type NoteLinks,
} from "../../domain/narrative";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import {
  CampaignRequired,
  DeleteDialog,
  ModuleHeading,
  NoRecords,
  SearchField,
} from "../sheets/shared";
import { NoteForm } from "./NoteForm";

export function NotesPage() {
  const campaign = useCampaign();
  return campaign ? (
    <Notebook key={campaign.id} campaign={campaign} />
  ) : (
    <div className="page-stack">
      <ModuleHeading title="Anotações" label="Ferramentas" icon={NotebookPen} />
      <CampaignRequired />
    </div>
  );
}
const linkLabels = {
  sessionIds: "Sessões",
  agentIds: "Agentes",
  npcIds: "NPCs",
  creatureIds: "Criaturas",
  locationIds: "Locais",
  evidenceIds: "Evidências",
} as const;
function options(campaign: Campaign) {
  return {
    sessionIds: campaign.sessions.map((item) => ({
      id: item.id,
      name: item.title,
    })),
    agentIds: campaign.agents,
    npcIds: campaign.npcs,
    creatureIds: campaign.creatures,
    locationIds: campaign.locations,
    evidenceIds: campaign.evidence.map((item) => ({
      id: item.id,
      name: item.title,
    })),
  };
}
function Notebook({ campaign }: { campaign: Campaign }) {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [favorites, setFavorites] = useState(false);
  const [params, setParams] = useSearchParams();
  const selected = params.get("note") ?? "";
  const setSelected = (id: string) =>
    setParams(id ? { note: id } : {}, { replace: true });
  const [newNote, setNewNote] = useState(false);
  const [deleting, setDeleting] = useState<Note>();
  const update = useWorkspace((state) => state.update);
  const tags = [...new Set(campaign.notes.flatMap((note) => note.tags))].sort(
    (a, b) => a.localeCompare(b, "pt-BR"),
  );
  const rows = campaign.notes
    .filter(
      (note) =>
        matches(query, note.title, note.body, ...note.tags) &&
        (!tag || note.tags.includes(tag)) &&
        (!favorites || note.favorite),
    )
    .sort(
      (a, b) =>
        Number(b.favorite) - Number(a.favorite) ||
        (b.updatedAt ?? b.at).localeCompare(a.updatedAt ?? a.at),
    );
  const note = campaign.notes.find((item) => item.id === selected) ?? rows[0];
  return (
    <div className="page-stack">
      <ModuleHeading
        title="Anotações"
        label="Ferramentas"
        icon={NotebookPen}
        action="Nova anotação"
        add={() => setNewNote(true)}
      />
      <div className="filter-bar">
        <SearchField label="Buscar anotação" value={query} change={setQuery} />
        <TextSelect
          label="Tag"
          value={tag}
          onChange={(event) => setTag(event.target.value)}
        >
          <option value="">Todas as tags</option>
          {tags.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </TextSelect>
        <Check
          label="Só favoritas"
          checked={favorites}
          onChange={(event) => setFavorites(event.target.checked)}
        />
      </div>
      <div className="narrative-grid notebook-grid">
        <section className="panel panel-section">
          <header className="section-head">
            <h2>Caderno do mestre</h2>
          </header>
          {rows.length ? (
            <ul className="record-list notebook-list">
              {rows.map((item) => (
                <li key={item.id}>
                  <button
                    aria-pressed={item.id === note?.id}
                    onClick={() => setSelected(item.id)}
                  >
                    {item.favorite && <Star size={15} fill="currentColor" />}
                    <span>{noteTitle(item)}</span>
                  </button>
                  <small>{item.tags.join(" · ")}</small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Nenhuma anotação neste filtro.</p>
          )}
        </section>
        {note ? (
          <NoteEditor
            key={note.id}
            campaign={campaign}
            note={note}
            remove={() => setDeleting(note)}
          />
        ) : (
          <NoRecords text="Crie uma anotação para abrir o editor." />
        )}
      </div>
      {newNote && (
        <Dialog title="Nova anotação" close={() => setNewNote(false)}>
          <NoteForm
            campaign={campaign}
            close={() => setNewNote(false)}
            complete={(entry) => setSelected(entry.id)}
          />
        </Dialog>
      )}
      {deleting && (
        <DeleteDialog
          name={noteTitle(deleting)}
          close={() => setDeleting(undefined)}
          remove={async () => {
            await update(
              campaign.id,
              (current) => ({
                notes: current.notes.filter((item) => item.id !== deleting.id),
              }),
              "Anotação excluída.",
            );
            if (selected === deleting.id) setSelected("");
          }}
        />
      )}
    </div>
  );
}

type Draft = Pick<Note, "title" | "body">;
function NoteEditor({
  campaign,
  note,
  remove,
}: {
  campaign: Campaign;
  note: Note;
  remove: () => void;
}) {
  const [draft, setDraft] = useState<Draft>({
    title: note.title,
    body: note.body,
  });
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [meta, setMeta] = useState(false);
  const [status, setStatus] = useState("Salvo");
  const pending = useRef<Partial<Draft>>({});
  const timer = useRef<number | null>(null);
  const saving = useRef(false);
  const update = useWorkspace((state) => state.update);
  const campaignId = campaign.id,
    noteId = note.id;
  const flush = useCallback(
    async function savePending(report = true) {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
      if (saving.current) return;
      const patch = pending.current;
      if (!Object.keys(patch).length) return;
      saving.current = true;
      pending.current = {};
      if (report) setStatus("Salvando…");
      try {
        await update(campaignId, (current) => ({
          notes: current.notes.map((item) =>
            item.id === noteId
              ? { ...item, ...patch, updatedAt: new Date().toISOString() }
              : item,
          ),
        }));
      } catch {
        pending.current = { ...patch, ...pending.current };
        if (report) setStatus("Falha ao salvar");
        return;
      } finally {
        saving.current = false;
      }
      if (Object.keys(pending.current).length) {
        if (timer.current === null) await savePending(report);
      } else if (report) setStatus("Salvo");
    },
    [campaignId, noteId, update],
  );
  useEffect(() => {
    const hide = () => {
      if (document.visibilityState === "hidden") void flush(false);
    };
    const pageHide = () => void flush(false);
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", pageHide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", pageHide);
      void flush(false);
    };
  }, [flush]);
  function edit(key: keyof Draft, value: string) {
    setDraft((item) => ({ ...item, [key]: value }));
    pending.current = { ...pending.current, [key]: value };
    if (timer.current !== null) window.clearTimeout(timer.current);
    setStatus("Alterações pendentes");
    timer.current = window.setTimeout(() => void flush(), 400);
  }
  const change = (
    patch:
      | Partial<Pick<Note, "tags" | "links">>
      | ((value: Note) => Partial<Pick<Note, "favorite">>),
    notice: string,
  ) =>
    update(
      campaignId,
      (current) => ({
        notes: current.notes.map((item) =>
          item.id === noteId
            ? {
                ...item,
                ...(typeof patch === "function" ? patch(item) : patch),
                updatedAt: new Date().toISOString(),
              }
            : item,
        ),
      }),
      notice,
    );
  const linked = options(campaign);
  const hasLinks = noteLinkKeys.some((key) => note.links[key].length > 0);
  return (
    <section className="panel panel-section note-editor">
      <header className="section-head">
        <h2>Editor de anotação</h2>
        <small className="muted" role="status">
          {status}
        </small>
      </header>
      <input
        aria-label="Título da anotação"
        placeholder="Título da anotação"
        value={draft.title}
        maxLength={120}
        onBlur={() => void flush()}
        onChange={(event) => edit("title", event.target.value)}
      />
      <div className="actions">
        <Button
          aria-pressed={mode === "write"}
          onClick={() => setMode("write")}
        >
          Editar texto
        </Button>
        <Button
          aria-pressed={mode === "preview"}
          onClick={() => {
            setMode("preview");
            void flush();
          }}
        >
          Prévia Markdown
        </Button>
        <Button
          aria-pressed={note.favorite}
          aria-label={note.favorite ? "Remover dos favoritos" : "Favoritar"}
          onClick={() =>
            safe(
              change(
                (item) => ({ favorite: !item.favorite }),
                "Favoritos atualizados.",
              ),
            )
          }
        >
          <Star size={15} fill={note.favorite ? "currentColor" : "none"} />{" "}
          Favorito
        </Button>
        <Button onClick={() => setMeta(true)}>Tags e vínculos</Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Excluir anotação"
          onClick={remove}
        >
          <Trash2 size={15} />
        </Button>
      </div>
      {mode === "write" ? (
        <textarea
          aria-label="Texto da anotação"
          rows={12}
          value={draft.body}
          onBlur={() => void flush()}
          onChange={(event) => edit("body", event.target.value)}
        />
      ) : (
        <div className="markdown-preview">
          <Markdown
            remarkPlugins={[remarkGfm]}
            skipHtml
            disallowedElements={["img"]}
          >
            {draft.body}
          </Markdown>
        </div>
      )}
      {status === "Falha ao salvar" && (
        <Button onClick={() => void flush()}>Tentar salvar novamente</Button>
      )}
      {(note.tags.length > 0 || hasLinks) && (
        <p className="muted">
          {[
            ...note.tags,
            ...noteLinkKeys.flatMap((key) =>
              linked[key]
                .filter((item) => note.links[key].includes(item.id))
                .map((item) => item.name),
            ),
          ].join(" · ")}
        </p>
      )}
      {meta && (
        <NoteMetadata
          note={note}
          campaign={campaign}
          close={() => setMeta(false)}
          save={(tags, links) => change({ tags, links }, "Vínculos salvos.")}
        />
      )}
    </section>
  );
}
function NoteMetadata({
  note,
  campaign,
  close,
  save,
}: {
  note: Note;
  campaign: Campaign;
  close: () => void;
  save: (tags: string[], links: NoteLinks) => Promise<void>;
}) {
  const records = options(campaign);
  return (
    <Dialog title="Tags e vínculos" close={close}>
      <EditForm
        close={close}
        submitLabel="Salvar vínculos"
        save={(data) =>
          save(
            [
              ...new Set(
                field(data, "tags")
                  .split(/[,;]/)
                  .map((item) => item.trim())
                  .filter(Boolean),
              ),
            ],
            noteLinksSchema.parse(
              Object.fromEntries(
                noteLinkKeys.map((key) => [key, data.getAll(key)]),
              ),
            ),
          )
        }
      >
        <TextField
          name="tags"
          label="Tags separadas por vírgula"
          defaultValue={note.tags.join(", ")}
          maxLength={400}
        />
        {noteLinkKeys.map((key) => (
          <LinkOptions
            key={key}
            label={linkLabels[key]}
            name={key}
            available={records[key]}
            selected={note.links[key]}
          />
        ))}
      </EditForm>
    </Dialog>
  );
}
