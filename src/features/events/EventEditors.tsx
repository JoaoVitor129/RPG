import { Dialog } from "../../components/ui/dialog";
import {
  EditForm,
  field,
  numberField,
  TextArea,
  TextField,
  TextSelect,
} from "../../components/shared/forms";
import type { Campaign } from "../../domain/campaign";
import {
  eventTableSchema,
  periods,
  repetitionLabels,
  terrorEventSchema,
  type EventTable,
  type TerrorEvent,
} from "../../domain/narrative";
import { Fields } from "../sheets/shared";

export function TableEditor({
  table,
  existing,
  save,
  close,
}: {
  table: EventTable;
  existing: boolean;
  save: (
    fields: Pick<
      EventTable,
      "name" | "description" | "sides" | "mode" | "repetition"
    >,
  ) => Promise<void>;
  close: () => void;
}) {
  return (
    <Dialog
      title={existing ? "Editar tabela" : "Nova tabela de terror"}
      close={close}
    >
      <EditForm
        close={close}
        submitLabel="Salvar tabela"
        save={(data) =>
          save({
            name: field(data, "name"),
            description: field(data, "description"),
            sides: numberField(data, "sides") ?? 12,
            mode: field(data, "mode") as EventTable["mode"],
            repetition: field(data, "repetition") as EventTable["repetition"],
          })
        }
      >
        <TextField
          name="name"
          label="Nome da tabela"
          required
          maxLength={120}
          defaultValue={table.name}
          autoFocus
        />
        <TextArea
          name="description"
          label="Descrição"
          defaultValue={table.description}
        />
        <div className="form-grid">
          <TextField
            name="sides"
            label="Faces do dado"
            type="number"
            min={2}
            max={100}
            required
            defaultValue={table.sides}
          />
          <TextSelect
            name="mode"
            label="Método de sorteio"
            defaultValue={table.mode}
          >
            <option value="range">Intervalos de resultados</option>
            <option value="weight">Pesos relativos</option>
          </TextSelect>
        </div>
        <TextSelect
          name="repetition"
          label="Repetição"
          defaultValue={table.repetition}
        >
          {Object.entries(repetitionLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </TextSelect>
      </EditForm>
    </Dialog>
  );
}

export function patchTable(
  table: EventTable,
  fields: Pick<
    EventTable,
    "name" | "description" | "sides" | "mode" | "repetition"
  >,
) {
  const entries =
    fields.mode === "range" && table.mode === "weight"
      ? table.entries.map((item, index) => ({
          ...item,
          from: index + 1,
          to: index + 1,
        }))
      : table.entries;
  const next = eventTableSchema.safeParse({ ...table, ...fields, entries });
  if (!next.success)
    throw new Error(
      "Confira o nome e as faces do dado. Os intervalos precisam caber nele sem se sobrepor.",
    );
  return next.data;
}

export function EventEditor({
  entry,
  table,
  campaign,
  existing,
  save,
  close,
}: {
  entry: TerrorEvent;
  table: EventTable;
  campaign: Campaign;
  existing: boolean;
  save: (entry: TerrorEvent) => Promise<void>;
  close: () => void;
}) {
  return (
    <Dialog
      title={existing ? "Editar evento" : "Novo evento de terror"}
      close={close}
    >
      <EditForm
        close={close}
        submitLabel="Salvar evento"
        save={async (data) => {
          const result = terrorEventSchema.safeParse({
            id: entry.id,
            title: field(data, "title"),
            text: field(data, "text"),
            consequence: field(data, "consequence"),
            test: field(data, "test"),
            difficulty: numberField(data, "difficulty"),
            triggerNotes: field(data, "triggerNotes"),
            weight: numberField(data, "weight") ?? entry.weight,
            from:
              table.mode === "range" ? numberField(data, "from") : entry.from,
            to: table.mode === "range" ? numberField(data, "to") : entry.to,
            activation: {
              minDay: numberField(data, "minDay"),
              maxDay: numberField(data, "maxDay"),
              period: numberField(data, "period"),
              meterId: field(data, "meter") || null,
              meterMin: numberField(data, "meterMin"),
            },
          });
          if (!result.success)
            throw new Error(
              "Confira o título, a descrição, a faixa de dias e as condições do medidor.",
            );
          await save(result.data);
        }}
      >
        <TextField
          name="title"
          label="Título do evento"
          required
          maxLength={120}
          defaultValue={entry.title}
          autoFocus
        />
        <TextArea
          name="text"
          label="Descrição narrativa"
          required
          rows={4}
          defaultValue={entry.text}
        />
        {table.mode === "range" ? (
          <div className="form-grid">
            <TextField
              name="from"
              label="Resultado inicial"
              type="number"
              min={1}
              max={table.sides}
              required
              defaultValue={entry.from ?? undefined}
            />
            <TextField
              name="to"
              label="Resultado final"
              type="number"
              min={1}
              max={table.sides}
              required
              defaultValue={entry.to ?? undefined}
            />
          </div>
        ) : (
          <TextField
            name="weight"
            label="Peso"
            type="number"
            min={1}
            max={10_000}
            required
            defaultValue={entry.weight}
          />
        )}
        <Fields title="Consequências e teste">
          <TextArea
            name="consequence"
            label="Consequências"
            defaultValue={entry.consequence}
          />
          <div className="form-grid">
            <TextField
              name="test"
              label="Teste sugerido"
              defaultValue={entry.test}
            />
            <TextField
              name="difficulty"
              label="DT sugerida"
              type="number"
              min={0}
              defaultValue={entry.difficulty ?? undefined}
            />
          </div>
        </Fields>
        <Fields title="Condições de ativação">
          <div className="form-grid">
            <TextField
              name="minDay"
              label="A partir do dia"
              type="number"
              min={1}
              defaultValue={entry.activation.minDay ?? undefined}
            />
            <TextField
              name="maxDay"
              label="Até o dia"
              type="number"
              min={1}
              defaultValue={entry.activation.maxDay ?? undefined}
            />
            <TextSelect
              name="period"
              label="Período"
              defaultValue={entry.activation.period ?? ""}
            >
              <option value="">Qualquer período</option>
              {periods.map((value, index) => (
                <option key={value} value={index}>
                  {value}
                </option>
              ))}
            </TextSelect>
            <TextSelect
              name="meter"
              label="Medidor exigido"
              defaultValue={entry.activation.meterId ?? ""}
            >
              <option value="">Sem medidor</option>
              {campaign.meters.map((meter) => (
                <option key={meter.id} value={meter.id}>
                  {meter.name}
                </option>
              ))}
            </TextSelect>
            <TextField
              name="meterMin"
              label="Valor mínimo do medidor"
              type="number"
              min={-10_000}
              max={10_000}
              defaultValue={entry.activation.meterMin ?? undefined}
            />
          </div>
          <TextArea
            name="triggerNotes"
            label="Orientações para o mestre"
            defaultValue={entry.triggerNotes}
          />
        </Fields>
      </EditForm>
    </Dialog>
  );
}
