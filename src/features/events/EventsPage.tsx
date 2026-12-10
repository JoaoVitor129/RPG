import { useState } from "react";
import { Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "../../components/ui/button";
import { makeId, type Campaign } from "../../domain/campaign";
import {
  eventAvailable,
  eventTableSchema,
  periods,
  repetitionLabels,
  terrorEventSchema,
  type EventTable,
  type TerrorEvent,
} from "../../domain/narrative";
import { useCampaign, useWorkspace } from "../../stores/workspace";
import {
  CampaignRequired,
  DataRows,
  DeleteDialog,
  Fields,
  ModuleHeading,
  NoRecords,
} from "../sheets/shared";
import { putById } from "../sheets/changes";
import { DrawEvents, EventResultView } from "./EventDraw";
import { EventEditor, patchTable, TableEditor } from "./EventEditors";

type Edit =
  | { kind: "table"; table: EventTable; existing: boolean }
  | { kind: "event"; entry: TerrorEvent; existing: boolean };
export function EventsPage() {
  const campaign = useCampaign();
  return campaign ? (
    <TerrorTables key={campaign.id} campaign={campaign} />
  ) : (
    <div className="page-stack">
      <ModuleHeading
        title="Eventos de terror"
        label="Operações"
        icon={Sparkles}
      />
      <CampaignRequired />
    </div>
  );
}
function TerrorTables({ campaign }: { campaign: Campaign }) {
  const [active, setActive] = useState("");
  const [edit, setEdit] = useState<Edit>();
  const [deleting, setDeleting] = useState<{
    title: string;
    eventId?: string;
  }>();
  const update = useWorkspace((state) => state.update);
  const table =
    campaign.eventTables.find((item) => item.id === active) ??
    campaign.eventTables[0];
  const formerResults = table
    ? campaign.activity.filter((item) =>
        table.entries.some((entry) => entry.text === item.body),
      )
    : [];
  const changeTable = (
    id: string,
    change: (table: EventTable) => EventTable,
    message: string,
  ) =>
    update(
      campaign.id,
      (current) => {
        if (!current.eventTables.some((item) => item.id === id))
          throw new Error("A tabela já foi removida.");
        return {
          eventTables: current.eventTables.map((item) =>
            item.id === id ? change(item) : item,
          ),
        };
      },
      message,
    );
  function createEvent() {
    if (!table) return;
    const first = Array.from(
      { length: table.sides },
      (_, index) => index + 1,
    ).find(
      (face) =>
        !table.entries.some(
          (item) =>
            item.from !== null &&
            item.to !== null &&
            face >= item.from &&
            face <= item.to,
        ),
    );
    const entry = terrorEventSchema.parse({
      id: makeId(),
      title: "Novo evento",
      text: "Descrição do evento",
      from: first ?? null,
      to: first ?? null,
    });
    setEdit({ kind: "event", entry: { ...entry, text: "" }, existing: false });
  }
  return (
    <div className="page-stack">
      <ModuleHeading
        title="Eventos de terror"
        label="Operações"
        icon={Sparkles}
        action="Nova tabela"
        add={() =>
          setEdit({
            kind: "table",
            existing: false,
            table: eventTableSchema.parse({
              id: makeId(),
              name: "Nova tabela",
              mode: "range",
              sides: 12,
              entries: [],
            }),
          })
        }
      />
      {table ? (
        <>
          <nav
            className="actions narrative-tabs"
            aria-label="Tabelas de terror"
          >
            {campaign.eventTables.map((item) => (
              <Button
                key={item.id}
                aria-pressed={item.id === table.id}
                variant={item.id === table.id ? "primary" : "secondary"}
                onClick={() => setActive(item.id)}
              >
                {item.name}
              </Button>
            ))}
          </nav>
          <div className="narrative-grid">
            <section className="panel panel-section">
              <header className="sheet-header">
                <div className="sheet-heading">
                  <p className="eyebrow">
                    {table.mode === "range" ? "1d" + table.sides : "Por peso"} ·{" "}
                    {repetitionLabels[table.repetition]}
                  </p>
                  <h2>{table.name}</h2>
                </div>
                <div className="actions">
                  <Button
                    size="icon"
                    aria-label="Editar tabela"
                    onClick={() =>
                      setEdit({ kind: "table", table, existing: true })
                    }
                  >
                    <Pencil size={15} />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Excluir tabela"
                    onClick={() => setDeleting({ title: table.name })}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
              </header>
              {table.description && (
                <p className="sheet-description">{table.description}</p>
              )}
              <DrawEvents key={table.id} campaign={campaign} table={table} />
              <Button onClick={createEvent}>
                <Plus size={16} /> Novo evento
              </Button>
              <ul className="record-list event-catalog">
                {table.entries.map((entry) => (
                  <li key={entry.id}>
                    <div className="sheet-header">
                      <div className="sheet-heading">
                        <p className="eyebrow">
                          {table.mode === "range"
                            ? entry.from === entry.to
                              ? entry.from
                              : entry.from + "–" + entry.to
                            : "Peso " + entry.weight}
                          {!eventAvailable(table, entry, campaign) &&
                            " · Fora das condições"}
                        </p>
                        <strong>{entry.title}</strong>
                      </div>
                      <Button
                        size="icon"
                        aria-label={"Editar " + entry.title}
                        onClick={() =>
                          setEdit({ kind: "event", entry, existing: true })
                        }
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={"Excluir " + entry.title}
                        onClick={() =>
                          setDeleting({ title: entry.title, eventId: entry.id })
                        }
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                    <p>{entry.text}</p>
                    <DataRows
                      rows={[
                        ["Orientações", entry.triggerNotes],
                        ["Consequências", entry.consequence],
                        ["Teste", entry.test],
                        ["DT", entry.difficulty],
                      ]}
                    />
                  </li>
                ))}
              </ul>
            </section>
            <section className="panel panel-section">
              <header className="section-head">
                <h2>Histórico da tabela</h2>
              </header>
              {table.history.length ? (
                <ol className="record-list narrative-history">
                  {table.history.map((entry) => (
                    <li key={entry.id}>
                      <Fields
                        title={
                          entry.title +
                          " · Dia " +
                          entry.day +
                          " · " +
                          periods[entry.period]
                        }
                      >
                        <EventResultView value={entry} />
                        <p className="muted">
                          {campaign.sessions.find(
                            (item) => item.id === entry.sessionId,
                          )?.title ?? "Sem sessão"}{" "}
                          · {new Date(entry.at).toLocaleString("pt-BR")}
                        </p>
                      </Fields>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="muted">Nenhum sorteio registrado nesta tabela.</p>
              )}
              {formerResults.length > 0 && (
                <Fields title="Sorteios anteriores à atualização">
                  <ul className="record-list narrative-history">
                    {formerResults.map((item, index) => (
                      <li key={index}>
                        {item.body}
                        <small>
                          {new Date(item.at).toLocaleString("pt-BR")}
                        </small>
                      </li>
                    ))}
                  </ul>
                </Fields>
              )}
            </section>
          </div>
        </>
      ) : (
        <NoRecords text="Nenhuma tabela cadastrada." />
      )}
      {edit?.kind === "table" && (
        <TableEditor
          table={edit.table}
          existing={edit.existing}
          close={() => setEdit(undefined)}
          save={async (fields) => {
            if (edit.existing)
              await changeTable(
                edit.table.id,
                (item) => patchTable(item, fields),
                "Tabela atualizada.",
              );
            else {
              const created = patchTable(edit.table, fields);
              await update(
                campaign.id,
                (current) => ({
                  eventTables: [...current.eventTables, created],
                }),
                "Tabela cadastrada.",
              );
              setActive(created.id);
            }
          }}
        />
      )}
      {edit?.kind === "event" && table && (
        <EventEditor
          entry={edit.entry}
          existing={edit.existing}
          table={table}
          campaign={campaign}
          close={() => setEdit(undefined)}
          save={(entry) =>
            changeTable(
              table.id,
              (current) => {
                const next = eventTableSchema.safeParse({
                  ...current,
                  entries: putById(current.entries, entry, edit.existing),
                });
                if (!next.success)
                  throw new Error(
                    "Os intervalos precisam caber no dado e não podem se sobrepor.",
                  );
                return next.data;
              },
              "Evento salvo.",
            )
          }
        />
      )}
      {deleting && table && (
        <DeleteDialog
          name={deleting.title}
          close={() => setDeleting(undefined)}
          remove={() => {
            const eventId = deleting.eventId;
            return eventId
              ? changeTable(
                  table.id,
                  (item) => ({
                    ...item,
                    entries: item.entries.filter(
                      (entry) => entry.id !== eventId,
                    ),
                  }),
                  "Evento excluído.",
                )
              : update(
                  campaign.id,
                  (current) => ({
                    eventTables: current.eventTables.filter(
                      (item) => item.id !== table.id,
                    ),
                  }),
                  "Tabela excluída.",
                );
          }}
        />
      )}
    </div>
  );
}
