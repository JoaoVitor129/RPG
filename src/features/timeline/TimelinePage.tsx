import { useState } from "react";
import { CalendarClock, Check, Clock3, Undo2, X } from "lucide-react";
import {
  EditForm,
  field,
  numberField,
  TextArea,
  TextField,
  TextSelect,
} from "../../components/shared/forms";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { advanceClock, makeId, type Campaign } from "../../domain/campaign";
import {
  nextTimeline,
  orderedTimeline,
  periods,
  postpone,
  reschedule,
  timelineSchema,
  timelineStatuses,
  type TimelineEntry,
} from "../../domain/narrative";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import {
  CampaignRequired,
  DeleteDialog,
  EditButton,
  ModuleHeading,
  NoRecords,
} from "../sheets/shared";
import { putById } from "../sheets/changes";

type Edit =
  | { kind: "clock" }
  | { kind: "postpone"; entry: TimelineEntry }
  | { kind: "entry"; entry: TimelineEntry; existing: boolean };
export function TimelinePage() {
  const campaign = useCampaign();
  return campaign ? (
    <Timeline key={campaign.id} campaign={campaign} />
  ) : (
    <div className="page-stack">
      <ModuleHeading
        title="Cronograma"
        label="Operações"
        icon={CalendarClock}
      />
      <CampaignRequired />
    </div>
  );
}
function Timeline({ campaign }: { campaign: Campaign }) {
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState<Edit>();
  const [deleting, setDeleting] = useState<TimelineEntry>();
  const update = useWorkspace((state) => state.update);
  const next = nextTimeline(campaign.timeline, campaign.day, campaign.period);
  const rows =
    filter === "next"
      ? next
      : orderedTimeline(campaign.timeline).filter(
          (item) => filter === "all" || filter === item.status,
        );
  const change = (
    id: string,
    apply: (entry: TimelineEntry) => TimelineEntry,
    notice: string,
  ) =>
    update(
      campaign.id,
      (current) => {
        if (!current.timeline.some((item) => item.id === id))
          throw new Error("O acontecimento já foi removido.");
        return {
          timeline: current.timeline.map((item) =>
            item.id === id ? apply(item) : item,
          ),
        };
      },
      notice,
    );
  const advance = (wholeDay: boolean) =>
    safe(
      update(
        campaign.id,
        (current) => advanceClock(current, wholeDay),
        "Horário narrativo atualizado.",
      ),
    );
  const close = () => setEditing(undefined);
  return (
    <div className="page-stack">
      <ModuleHeading
        title="Cronograma"
        label="Operações"
        icon={CalendarClock}
        action="Novo acontecimento"
        add={() =>
          setEditing({
            kind: "entry",
            existing: false,
            entry: timelineSchema.parse({
              id: makeId(),
              title: "Novo acontecimento",
              day: campaign.day,
              period: campaign.period,
              sessionId: campaign.activeSession,
            }),
          })
        }
      />
      <section className="panel panel-section narrative-clock">
        <header className="section-head">
          <h2>
            <Clock3 size={18} /> Dia {campaign.day} · {periods[campaign.period]}
          </h2>
          <span className="eyebrow">{campaign.cycle} dias no ciclo</span>
        </header>
        <div className="actions">
          <Button
            disabled={
              campaign.day === campaign.cycle &&
              campaign.period === periods.length - 1
            }
            onClick={() => advance(false)}
          >
            Avançar horário
          </Button>
          <Button
            disabled={campaign.day === campaign.cycle}
            onClick={() => advance(true)}
          >
            Avançar dia
          </Button>
          <Button onClick={() => setEditing({ kind: "clock" })}>
            Ajustar relógio
          </Button>
        </div>
      </section>
      <div className="filter-bar">
        <TextSelect
          label="Mostrar acontecimentos"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="all">Todos</option>
          <option value="next">Próximos</option>
          {Object.entries(timelineStatuses).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </TextSelect>
      </div>
      <div className="narrative-list">
        {rows.map((entry) => (
          <article key={entry.id} className="panel panel-section">
            <header className="sheet-header">
              <div className="sheet-heading">
                <p className="eyebrow">
                  Dia {entry.day} ·{" "}
                  {entry.period === null
                    ? "Dia inteiro"
                    : periods[entry.period]}{" "}
                  · {timelineStatuses[entry.status]}
                </p>
                <h2>{entry.title}</h2>
              </div>
              <EditButton
                name={entry.title}
                onClick={() =>
                  setEditing({ kind: "entry", entry, existing: true })
                }
              />
            </header>
            {entry.description && (
              <p className="sheet-description">{entry.description}</p>
            )}
            {entry.sessionId && (
              <p className="muted">
                {
                  campaign.sessions.find((item) => item.id === entry.sessionId)
                    ?.title
                }
              </p>
            )}
            {entry.postponements.length > 0 && (
              <p className="muted">
                Reagendado {entry.postponements.length} vez(es). Data anterior:
                dia {entry.postponements.at(-1)?.fromDay}.
              </p>
            )}
            <div className="actions">
              {entry.status === "planned" ? (
                <>
                  <Button
                    disabled={
                      entry.day >= campaign.cycle &&
                      entry.period === periods.length - 1
                    }
                    onClick={() => setEditing({ kind: "postpone", entry })}
                  >
                    <CalendarClock size={15} /> Adiar
                  </Button>
                  <Button
                    onClick={() =>
                      safe(
                        change(
                          entry.id,
                          (item) => ({ ...item, status: "completed" }),
                          "Acontecimento concluído.",
                        ),
                      )
                    }
                  >
                    <Check size={15} /> Concluir
                  </Button>
                  <Button
                    onClick={() =>
                      safe(
                        change(
                          entry.id,
                          (item) => ({ ...item, status: "cancelled" }),
                          "Acontecimento cancelado.",
                        ),
                      )
                    }
                  >
                    <X size={15} /> Cancelar acontecimento
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() =>
                    safe(
                      change(
                        entry.id,
                        (item) => ({ ...item, status: "planned" }),
                        "Acontecimento reaberto.",
                      ),
                    )
                  }
                >
                  <Undo2 size={15} /> Reabrir
                </Button>
              )}
              <Button variant="ghost" onClick={() => setDeleting(entry)}>
                Excluir
              </Button>
            </div>
          </article>
        ))}
      </div>
      {!rows.length && <NoRecords text="Nenhum acontecimento neste filtro." />}
      {editing?.kind === "clock" && (
        <Dialog title="Ajustar relógio" close={close}>
          <EditForm
            close={close}
            submitLabel="Ajustar relógio"
            save={(data) =>
              update(
                campaign.id,
                (current) => {
                  const day = numberField(data, "day");
                  const period = numberField(data, "period");
                  if (!day || day > current.cycle || period === null)
                    throw new Error(
                      "Escolha um dia e período dentro do ciclo.",
                    );
                  return { day, period };
                },
                "Horário narrativo atualizado.",
              )
            }
          >
            <ClockFields
              day={campaign.day}
              max={campaign.cycle}
              period={campaign.period}
              requirePeriod
            />
          </EditForm>
        </Dialog>
      )}
      {editing?.kind === "postpone" && (
        <Dialog title="Adiar acontecimento" close={close}>
          <EditForm
            close={close}
            submitLabel="Confirmar adiamento"
            save={(data) =>
              change(
                editing.entry.id,
                (entry) =>
                  postpone(
                    entry,
                    numberField(data, "day") ?? entry.day,
                    numberField(data, "period"),
                  ),
                "Acontecimento adiado.",
              )
            }
          >
            <p>{editing.entry.title}</p>
            <ClockFields
              day={Math.min(campaign.cycle, editing.entry.day + 1)}
              max={campaign.cycle}
              period={editing.entry.period}
            />
          </EditForm>
        </Dialog>
      )}
      {editing?.kind === "entry" && (
        <TimelineEditor
          entry={editing.entry}
          existing={editing.existing}
          campaign={campaign}
          close={close}
          save={(entry) =>
            update(
              campaign.id,
              (current) => {
                const previous = current.timeline.find(
                  (item) => item.id === entry.id,
                );
                const next = previous
                  ? {
                      ...entry,
                      postponements: reschedule(
                        previous,
                        entry.day,
                        entry.period,
                      ).postponements,
                    }
                  : entry;
                return {
                  timeline: putById(current.timeline, next, editing.existing),
                };
              },
              "Cronograma salvo.",
            )
          }
        />
      )}
      {deleting && (
        <DeleteDialog
          name={deleting.title}
          close={() => setDeleting(undefined)}
          remove={() =>
            update(
              campaign.id,
              (current) => ({
                timeline: current.timeline.filter(
                  (item) => item.id !== deleting.id,
                ),
              }),
              "Acontecimento excluído.",
            )
          }
        />
      )}
    </div>
  );
}
function ClockFields({
  day,
  max,
  period,
  requirePeriod = false,
}: {
  day: number;
  max: number;
  period: number | null;
  requirePeriod?: boolean;
}) {
  return (
    <div className="form-grid">
      <TextField
        name="day"
        label="Dia"
        type="number"
        min={1}
        max={max}
        required
        defaultValue={day}
      />
      <TextSelect
        name="period"
        label="Período"
        defaultValue={period ?? ""}
        required={requirePeriod}
      >
        {!requirePeriod && <option value="">Dia inteiro</option>}
        {periods.map((value, index) => (
          <option key={value} value={index}>
            {value}
          </option>
        ))}
      </TextSelect>
    </div>
  );
}
function TimelineEditor({
  entry,
  existing,
  campaign,
  close,
  save,
}: {
  entry: TimelineEntry;
  existing: boolean;
  campaign: Campaign;
  close: () => void;
  save: (value: TimelineEntry) => Promise<void>;
}) {
  return (
    <Dialog
      title={existing ? "Editar acontecimento" : "Novo acontecimento"}
      close={close}
    >
      <EditForm
        close={close}
        submitLabel="Salvar acontecimento"
        save={(data) =>
          save(
            timelineSchema.parse({
              ...entry,
              title: field(data, "title"),
              day: numberField(data, "day"),
              period: numberField(data, "period"),
              description: field(data, "description"),
              sessionId: field(data, "session") || null,
            }),
          )
        }
      >
        <TextField
          label="Título"
          name="title"
          required
          maxLength={120}
          defaultValue={entry.title}
          autoFocus
        />
        <ClockFields
          day={entry.day}
          max={Math.max(campaign.cycle, entry.day)}
          period={entry.period}
        />
        <TextArea
          label="Descrição"
          name="description"
          defaultValue={entry.description}
        />
        <TextSelect
          label="Sessão relacionada"
          name="session"
          defaultValue={entry.sessionId ?? ""}
        >
          <option value="">Sem sessão</option>
          {campaign.sessions.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </TextSelect>
      </EditForm>
    </Dialog>
  );
}
