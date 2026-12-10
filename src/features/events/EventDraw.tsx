import { useState } from "react";
import { Dices } from "lucide-react";
import { TextSelect } from "../../components/shared/forms";
import { Button } from "../../components/ui/button";
import type { Campaign } from "../../domain/campaign";
import {
  chooseEvent,
  eventAvailable,
  type EventResult,
  type EventTable,
} from "../../domain/narrative";
import { useWorkspace } from "../../stores/workspace";

export function EventResultView({ value }: { value: EventResult }) {
  return (
    <div className="event-result" aria-live="polite">
      <span className="eyebrow">
        {value.manual
          ? "Seleção manual"
          : value.face === null
            ? "Sorteio por peso"
            : "Resultado " + value.face}
      </span>
      <strong>{value.title}</strong>
      <p>{value.text}</p>
      {value.consequence && (
        <p>
          <strong>Consequências</strong> {value.consequence}
        </p>
      )}
      {value.test && (
        <p>
          <strong>Teste sugerido</strong> {value.test}
          {value.difficulty !== null && " · DT " + value.difficulty}
        </p>
      )}
    </div>
  );
}

export function useEventDraw(campaign: Campaign) {
  const update = useWorkspace((state) => state.update);
  const [result, setResult] = useState<EventResult>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  function reset() {
    setResult(undefined);
    setError("");
  }
  async function draw(tableId: string, eventId?: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    setResult(undefined);
    let latest: EventResult | undefined;
    try {
      await update(campaign.id, (current) => {
        const table = current.eventTables.find((item) => item.id === tableId);
        if (!table) throw new Error("A tabela não está disponível.");
        const outcome = chooseEvent(table, current, eventId);
        latest = outcome.entry;
        return {
          eventTables: current.eventTables.map((item) =>
            item.id === tableId ? outcome.table : item,
          ),
        };
      });
      setResult(latest);
    } catch (issue) {
      setError(
        issue instanceof Error ? issue.message : "Não foi possível sortear.",
      );
    } finally {
      setBusy(false);
    }
  }
  return { result, error, busy, draw, reset };
}

export function DrawEvents({
  campaign,
  table,
}: {
  campaign: Campaign;
  table?: EventTable;
}) {
  const [tableId, setTableId] = useState(
    table?.id ?? campaign.eventTables[0]?.id ?? "",
  );
  const [manual, setManual] = useState("");
  const { result, error, busy, draw, reset } = useEventDraw(campaign);
  const selected =
    campaign.eventTables.find((item) => item.id === tableId) ??
    campaign.eventTables[0];
  if (!selected)
    return <p className="muted">Cadastre uma tabela antes de sortear.</p>;
  const eligible = selected.entries.some((entry) =>
    eventAvailable(selected, entry, campaign),
  );
  return (
    <div className="stack">
      {!table && campaign.eventTables.length > 1 && (
        <TextSelect
          label="Tabela de terror"
          value={selected.id}
          disabled={busy}
          onChange={(event) => {
            setTableId(event.target.value);
            setManual("");
            reset();
          }}
        >
          {campaign.eventTables.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </TextSelect>
      )}
      <div className="actions">
        <Button
          variant="primary"
          onClick={() => void draw(selected.id)}
          disabled={busy || !eligible}
        >
          <Dices size={17} /> Sortear evento
        </Button>
        {!eligible && (
          <span className="muted">Nenhum evento elegível agora.</span>
        )}
      </div>
      {selected.entries.length > 0 && (
        <div className="event-manual">
          <TextSelect
            label="Selecionar evento manualmente"
            value={manual}
            disabled={busy}
            onChange={(event) => setManual(event.target.value)}
          >
            <option value="">Escolha um evento</option>
            {selected.entries.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.title} ·{" "}
                {entry.text.length > 48
                  ? entry.text.slice(0, 48) + "…"
                  : entry.text}
              </option>
            ))}
          </TextSelect>
          <Button
            disabled={
              busy ||
              !manual ||
              !selected.entries.some((entry) => entry.id === manual)
            }
            onClick={() => void draw(selected.id, manual)}
          >
            Registrar seleção
          </Button>
        </div>
      )}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      {result && (
        <div role="region" aria-label="Último resultado">
          <EventResultView value={result} />
        </div>
      )}
    </div>
  );
}
