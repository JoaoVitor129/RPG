import { useState } from "react";
import { Dices } from "lucide-react";
import { Button } from "../../components/ui/button";
import {
  Check,
  field,
  numberField,
  TextField,
  TextSelect,
} from "../../components/shared/forms";
import { makeId, type Campaign } from "../../domain/campaign";
import {
  labels,
  modes,
  rollDice,
  skillPool,
  type DiceMode,
  type RollEntry,
  type RollResult,
} from "../../domain/dice";
import type { Agent, Skill } from "../../domain/sheets";
import { useWorkspace } from "../../stores/workspace";

export function RollBreakdown({ result }: { result: RollResult }) {
  return (
    <div className="dice-result" aria-live="polite">
      <strong>{result.total}</strong>
      <span>
        Dados: {result.dice.join(", ")} · Modificador: {result.modifier}
      </span>
      <span>
        {labels[result.mode]}: {result.selected}
      </span>
      {result.difficulty !== null && (
        <span>
          DT {result.difficulty} · {result.success ? "Sucesso" : "Falha"}
        </span>
      )}
      {result.critical && <span>Ameaça de crítico ×{result.multiplier}</span>}
      {result.damage && (
        <span>
          Dano crítico: {result.damage.total} ({result.damage.dice.join(", ")};
          modificador {result.damage.modifier})
        </span>
      )}
    </div>
  );
}

export function DiceForm({
  campaign,
  agent,
  skill,
}: {
  campaign?: Campaign;
  agent?: Agent;
  skill?: Skill;
}) {
  const [expression, setExpression] = useState("1d20");
  const [mode, setMode] = useState<DiceMode>("sum");
  const [manual, setManual] = useState(false);
  const [result, setResult] = useState<RollEntry>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const update = useWorkspace((state) => state.update);
  const score = agent && skill ? agent.attributes[skill.attribute] : null;
  const pool = score !== null && skill ? skillPool(score, skill.bonus) : null;

  return (
    <form
      className="stack sheet-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const data = new FormData(event.currentTarget);
        setBusy(true);
        setResult(undefined);
        setError("");
        try {
          if (skill && !pool && !manual)
            throw new Error("Preencha o atributo da perícia antes de rolar.");
          const chosenExpression = manual
            ? expression
            : (pool?.expression ?? expression);
          const roll = rollDice(chosenExpression, {
            mode: manual ? mode : (pool?.mode ?? mode),
            difficulty: numberField(data, "difficulty") ?? undefined,
            natural20: data.has("natural20"),
            threat: numberField(data, "threat") ?? undefined,
            multiplier: numberField(data, "multiplier") ?? undefined,
            criticalDamage: field(data, "criticalDamage"),
          });
          const actorId = agent?.id ?? (field(data, "actor") || null);
          const actorName =
            agent?.name ??
            campaign?.agents.find((item) => item.id === actorId)?.name ??
            "";
          const entry = {
            ...roll,
            id: makeId(),
            expression: chosenExpression,
            label: skill?.name ?? chosenExpression,
            at: new Date().toISOString(),
            sessionId: campaign?.activeSession ?? null,
            actorId,
            actorName,
            secret: data.has("secret"),
          };
          if (campaign)
            await update(campaign.id, (current) => ({
              rolls: [entry, ...current.rolls],
            }));
          setResult(entry);
        } catch (issue) {
          setError(
            issue instanceof Error
              ? issue.message
              : "Não foi possível rolar os dados.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      {skill && (
        <>
          <p className="skill-pool">
            {agent?.name} ·{" "}
            {pool
              ? pool.expression + " · " + labels[pool.mode]
              : "Atributo pendente"}
          </p>
          <Check
            label="Ajustar os dados manualmente"
            checked={manual}
            onChange={(event) => {
              setManual(event.target.checked);
              if (event.target.checked && pool) {
                setExpression(pool.expression);
                setMode(pool.mode);
              }
            }}
          />
        </>
      )}
      {(!skill || manual) && (
        <>
          <div className="form-grid">
            <label>
              Expressão
              <input
                value={expression}
                onChange={(event) => setExpression(event.target.value)}
                autoFocus
                required
                maxLength={30}
              />
            </label>
            <TextSelect
              label="Seleção dos dados"
              value={mode}
              onChange={(event) => setMode(event.target.value as DiceMode)}
            >
              {modes.map((value) => (
                <option key={value} value={value}>
                  {labels[value]}
                </option>
              ))}
            </TextSelect>
          </div>
          <div className="dice-presets" aria-label="Dados disponíveis">
            {[4, 6, 8, 10, 12, 20, 100].map((faces) => (
              <Button
                key={faces}
                onClick={() => setExpression("1d" + faces)}
                aria-pressed={expression.toLowerCase() === "1d" + faces}
              >
                D{faces}
              </Button>
            ))}
          </div>
        </>
      )}
      <div className="form-grid">
        <TextField
          label="DT"
          name="difficulty"
          type="number"
          min={0}
          placeholder="Opcional"
        />
        {!agent && campaign && (
          <TextSelect label="Responsável" name="actor">
            <option value="">Mestre</option>
            {campaign.agents.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </TextSelect>
        )}
      </div>
      <details className="sheet-group">
        <summary>Opções de teste e crítico</summary>
        <div className="stack">
          <Check
            name="natural20"
            label="20 natural é sucesso automático"
            defaultChecked={Boolean(skill)}
          />
          <div className="form-grid">
            <TextField
              name="threat"
              label="Margem de ameaça (d20)"
              type="number"
              min={1}
              max={20}
              placeholder="Opcional"
            />
            <TextField
              name="multiplier"
              label="Multiplicador"
              type="number"
              min={2}
              max={10}
              defaultValue={2}
            />
          </div>
          <TextField
            name="criticalDamage"
            label="Dano do crítico"
            placeholder="Ex.: 2d8+5"
          />
          <p className="muted">
            Em uma ameaça, o multiplicador aumenta a quantidade de dados de
            dano. O modificador é somado uma vez.
          </p>
        </div>
      </details>
      {campaign && <Check name="secret" label="Rolagem secreta do mestre" />}
      <Button
        type="submit"
        variant="primary"
        disabled={busy || Boolean(skill && !pool && !manual)}
      >
        <Dices size={16} /> Rolar
      </Button>
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
      {result && (
        <>
          <RollBreakdown result={result} />
          <p className="muted">
            {result.actorName || "Mestre"} ·{" "}
            {new Date(result.at).toLocaleTimeString("pt-BR")}
            {result.secret && " · Secreta"}
          </p>
        </>
      )}
    </form>
  );
}
