import { useState } from "react";
import { Activity, MonitorUp, Plus, Trash2 } from "lucide-react";
import { Dialog } from "../../components/ui/dialog";
import { Button } from "../../components/ui/button";
import {
  EditForm,
  field,
  numberField,
  TextArea,
  TextField,
  TextSelect,
} from "../../components/shared/forms";
import { makeId, type Campaign } from "../../domain/campaign";
import { meterSchema, setMeterValue, type Meter } from "../../domain/narrative";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import {
  meterSlide,
  publish,
  clearMeterSlide,
  synchronizeMeter,
} from "../presentation/channel";
import {
  CampaignRequired,
  DataRows,
  DeleteDialog,
  EditButton,
  Fields,
  ModuleHeading,
  NoRecords,
} from "../sheets/shared";
import { putById } from "../sheets/changes";
import { MeterDisplay, useMeterAdjustment } from "./MeterDisplay";

export function MetersPage() {
  const campaign = useCampaign();
  return campaign ? (
    <Meters key={campaign.id} campaign={campaign} />
  ) : (
    <div className="page-stack">
      <ModuleHeading title="Medidores" label="Operações" icon={Activity} />
      <CampaignRequired />
    </div>
  );
}
function Meters({ campaign }: { campaign: Campaign }) {
  const [editor, setEditor] = useState<{ value: Meter; existing: boolean }>();
  const [deleting, setDeleting] = useState<Meter>();
  const adjust = useMeterAdjustment(campaign);
  const { update, feedback } = useWorkspace();
  return (
    <div className="page-stack">
      <ModuleHeading
        title="Medidores"
        label="Operações"
        icon={Activity}
        action="Novo medidor"
        add={() =>
          setEditor({
            value: meterSchema.parse({
              id: makeId(),
              name: "Novo medidor",
              min: 0,
              max: 5,
              initial: 0,
              value: 0,
              stages: [],
            }),
            existing: false,
          })
        }
      />
      <div className="sheet-list">
        {campaign.meters.map((meter) => (
          <article key={meter.id} className="panel panel-section sheet-card">
            <header className="sheet-header">
              <div className="sheet-heading">
                <p className="eyebrow">
                  Medidor narrativo ·{" "}
                  {meter.visibility === "public" ? "Público" : "Mestre"}
                </p>
                <h2>{meter.name}</h2>
              </div>
              <div className="actions">
                <EditButton
                  name={meter.name}
                  onClick={() => setEditor({ value: meter, existing: true })}
                />
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={"Excluir " + meter.name}
                  onClick={() => setDeleting(meter)}
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            </header>
            {meter.description && (
              <p className="sheet-description">{meter.description}</p>
            )}
            <MeterDisplay
              meter={meter}
              adjust={(delta) => safe(adjust(meter.id, delta))}
            />
            <DataRows
              rows={[
                ["Mínimo", meter.min],
                ["Máximo", meter.max],
                ["Valor de reset", meter.initial],
              ]}
            />
            {!!meter.stages.length && (
              <Fields title="Estágios e consequências">
                <ul className="record-list">
                  {[...meter.stages]
                    .sort((a, b) => a.at - b.at)
                    .map((stage) => (
                      <li key={stage.at}>
                        <strong>
                          {stage.at} · {stage.name}
                        </strong>
                        {stage.consequence && <p>{stage.consequence}</p>}
                      </li>
                    ))}
                </ul>
              </Fields>
            )}
            <Fields title="Histórico de alterações">
              <ul className="record-list narrative-history">
                {[...meter.history].reverse().map((entry, index) => (
                  <li key={index}>
                    {entry.value}
                    <small>{new Date(entry.at).toLocaleString("pt-BR")}</small>
                  </li>
                ))}
                {!meter.history.length && (
                  <li className="muted">Nenhuma alteração registrada.</li>
                )}
              </ul>
            </Fields>
            {meter.visibility === "public" && (
              <Button
                onClick={() => {
                  publish(meterSlide(campaign.id, meter));
                  feedback("Medidor enviado à apresentação.");
                }}
              >
                <MonitorUp size={15} /> Exibir medidor
              </Button>
            )}
          </article>
        ))}
      </div>
      {!campaign.meters.length && (
        <NoRecords text="Nenhum medidor cadastrado." />
      )}
      {editor && (
        <MeterEditor
          meter={editor.value}
          existing={editor.existing}
          close={() => setEditor(undefined)}
          save={async (candidate) => {
            let saved: Meter | undefined;
            await update(
              campaign.id,
              (current) => {
                const before = current.meters.find(
                  (item) => item.id === candidate.id,
                );
                saved = before
                  ? setMeterValue(
                      {
                        ...candidate,
                        value: before.value,
                        history: before.history,
                      },
                      candidate.value,
                    )
                  : candidate;
                return {
                  meters: putById(current.meters, saved, editor.existing),
                };
              },
              "Medidor salvo.",
            );
            if (saved) synchronizeMeter(campaign.id, saved);
          }}
        />
      )}
      {deleting && (
        <DeleteDialog
          name={deleting.name}
          close={() => setDeleting(undefined)}
          remove={async () => {
            await update(
              campaign.id,
              (current) => ({
                meters: current.meters.filter(
                  (item) => item.id !== deleting.id,
                ),
                eventTables: current.eventTables.map((table) => ({
                  ...table,
                  entries: table.entries.map((event) =>
                    event.activation.meterId === deleting.id
                      ? {
                          ...event,
                          activation: {
                            ...event.activation,
                            meterId: null,
                            meterMin: null,
                          },
                        }
                      : event,
                  ),
                })),
              }),
              "Medidor excluído.",
            );
            clearMeterSlide(campaign.id, deleting.id);
          }}
        />
      )}
    </div>
  );
}

function MeterEditor({
  meter,
  existing,
  close,
  save,
}: {
  meter: Meter;
  existing: boolean;
  close: () => void;
  save: (meter: Meter) => Promise<void>;
}) {
  const [stages, setStages] = useState(() =>
    meter.stages.map((stage) => ({ ...stage, id: makeId() })),
  );
  return (
    <Dialog
      title={existing ? "Editar " + meter.name : "Novo medidor"}
      close={close}
    >
      <EditForm
        close={close}
        submitLabel="Salvar medidor"
        save={async (data) => {
          const next = meterSchema.safeParse({
            ...meter,
            name: field(data, "name"),
            description: field(data, "description"),
            min: numberField(data, "min"),
            max: numberField(data, "max"),
            initial: numberField(data, "initial"),
            value: numberField(data, "value"),
            color: field(data, "color"),
            visibility: field(data, "visibility"),
            stages: stages.map((stage) => ({
              name: field(data, "stage-" + stage.id),
              at: numberField(data, "at-" + stage.id),
              consequence: field(data, "consequence-" + stage.id),
            })),
          });
          if (!next.success)
            throw new Error(
              "Confira o intervalo e use um único estágio por valor. Os valores inicial e atual precisam caber nos limites.",
            );
          await save(next.data);
        }}
      >
        <TextField
          name="name"
          label="Nome do medidor"
          required
          maxLength={120}
          defaultValue={meter.name}
          autoFocus
        />
        <TextArea
          name="description"
          label="Descrição"
          defaultValue={meter.description}
        />
        <div className="form-grid">
          {(
            [
              ["min", "Mínimo"],
              ["max", "Máximo"],
              ["initial", "Valor inicial"],
              ["value", "Valor atual"],
            ] as const
          ).map(([key, label]) => (
            <TextField
              key={key}
              name={key}
              label={label}
              type="number"
              min={-10_000}
              max={10_000}
              required
              defaultValue={meter[key]}
            />
          ))}
          <TextField
            name="color"
            label="Cor"
            type="color"
            defaultValue={meter.color}
          />
          <TextSelect
            name="visibility"
            label="Visibilidade"
            defaultValue={meter.visibility}
          >
            <option value="private">Só mestre</option>
            <option value="public">Pode ser apresentado</option>
          </TextSelect>
        </div>
        <Fields title="Estágios e consequências" open>
          {stages.map((stage) => (
            <fieldset className="stack" key={stage.id}>
              <legend>Estágio</legend>
              <div className="form-grid">
                <TextField
                  name={"stage-" + stage.id}
                  label="Nome do estágio"
                  required
                  maxLength={120}
                  defaultValue={stage.name}
                />
                <TextField
                  name={"at-" + stage.id}
                  label="Ativar no valor"
                  type="number"
                  min={-10_000}
                  max={10_000}
                  required
                  defaultValue={stage.at}
                />
              </div>
              <TextArea
                name={"consequence-" + stage.id}
                label="Consequências"
                defaultValue={stage.consequence}
              />
              <Button
                size="icon"
                aria-label="Remover estágio"
                onClick={() =>
                  setStages((items) =>
                    items.filter((item) => item.id !== stage.id),
                  )
                }
              >
                <Trash2 size={15} />
              </Button>
            </fieldset>
          ))}
          <Button
            onClick={() =>
              setStages((items) => [
                ...items,
                { id: makeId(), at: meter.min, name: "", consequence: "" },
              ])
            }
          >
            <Plus size={15} /> Adicionar estágio
          </Button>
        </Fields>
      </EditForm>
    </Dialog>
  );
}
