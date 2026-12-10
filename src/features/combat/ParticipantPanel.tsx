import { useState } from "react";
import {
  Dices,
  Eye,
  HeartPulse,
  Minus,
  Plus,
  Sparkles,
  Swords,
  X,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import {
  EditForm,
  field,
  numberField,
  TextField,
  TextSelect,
} from "../../components/shared/forms";
import {
  changeActor,
  editActor,
  isEffective,
  removeCondition,
  resourceKeys,
  resourceLabels,
  rollCombat,
  sourceLabels,
  triggerAbility,
  type Combat,
  type CombatAbility,
  type Participant,
  type ResourceKey,
} from "../../domain/combat";
import type { DiceMode } from "../../domain/dice";
import { safe } from "../../stores/workspace";
import { DataRows, Fields } from "../sheets/shared";
import {
  AbilityForm,
  CombatRollForm,
  ResourceOverride,
  type Change,
} from "./CombatForms";

const timing = {
  manual: "Manual",
  start: "Início do turno",
  end: "Fim do turno",
} as const;
const costs = {
  hp: "Aplicar dano",
  effort: "Gastar PE",
  sanity: "Dano mental",
} as const;
type Action =
  | { kind: "resource"; key: ResourceKey; sign: 1 | -1 }
  | { kind: "override" | "condition" | "phase" }
  | { kind: "ability"; value?: CombatAbility }
  | { kind: "trigger"; value: CombatAbility }
  | { kind: "roll"; title: string; formula: string; mode: DiceMode };

export function ParticipantPanel({
  combat,
  actor,
  change,
}: {
  combat: Combat;
  actor: Participant;
  change: Change;
}) {
  const [action, setAction] = useState<Action>();
  const close = () => setAction(undefined);
  const addAbility = (value: CombatAbility) =>
    change("Habilidade salva.", (current) => {
      const source = current.frame.participants.find(
        (item) => item.id === actor.id,
      );
      if (!source) throw new Error("Participante não encontrado.");
      const abilities = source.abilities.some((item) => item.id === value.id)
        ? source.abilities.map((item) => (item.id === value.id ? value : item))
        : [...source.abilities, value];
      return editActor(
        current,
        actor.id,
        { abilities },
        `${actor.name} · habilidade ${value.name} configurada.`,
      );
    });
  return (
    <section className="panel panel-section combat-participant">
      <header className="sheet-header">
        <div className="sheet-heading">
          <p className="eyebrow">
            {sourceLabels[actor.source]}
            {combat.frame.activeId === actor.id && " · Turno ativo"}
          </p>
          <h2>{actor.name}</h2>
        </div>
        <Button onClick={() => setAction({ kind: "override" })}>
          <HeartPulse size={16} /> Ajustar valores
        </Button>
      </header>
      <div className="sheet-resources">
        {resourceKeys.map((key) => {
          const value = actor.resources[key];
          return (
            <div key={key} className={"resource-tile " + key}>
              <div>
                <strong>{resourceLabels[key]}</strong>
                <span>
                  {value ? value.current + "/" + value.max : "A definir"}
                </span>
              </div>
              <progress
                max={value?.max || 1}
                value={value?.current ?? 0}
                aria-label={resourceLabels[key]}
              />
              <div className="actions">
                <Button
                  size="icon"
                  disabled={!value}
                  title={costs[key]}
                  aria-label={costs[key]}
                  onClick={() => setAction({ kind: "resource", key, sign: -1 })}
                >
                  <Minus size={16} />
                </Button>
                <Button
                  size="icon"
                  disabled={!value}
                  title={"Recuperar " + resourceLabels[key]}
                  aria-label={"Recuperar " + resourceLabels[key]}
                  onClick={() => setAction({ kind: "resource", key, sign: 1 })}
                >
                  <Plus size={16} />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
      <DataRows
        rows={[
          ["Defesa", actor.defenses.defense],
          ["Esquiva", actor.defenses.dodge],
          ["Bloqueio", actor.defenses.block],
          [
            "Resistências",
            actor.resistances
              .filter((item) => isEffective(actor, item))
              .map((item) => item.type + " " + item.value)
              .join(", "),
          ],
          ["Vulnerabilidades", actor.vulnerabilities.join(", ")],
          ["Imunidades", actor.immunities.join(", ")],
        ]}
      />
      <div className="actions">
        <Button onClick={() => setAction({ kind: "condition" })}>
          <Plus size={15} /> Condição
        </Button>
        <Button onClick={() => setAction({ kind: "phase" })}>
          <Sparkles size={15} />{" "}
          {actor.phase ? "Fase: " + actor.phase : "Definir fase"}
        </Button>
        {actor.enigma && (
          <Button
            aria-pressed={actor.solved}
            onClick={() =>
              safe(
                change("Enigma atualizado.", (current) => {
                  const source = current.frame.participants.find(
                    (item) => item.id === actor.id,
                  );
                  if (!source) throw new Error("Participante não encontrado.");
                  return editActor(
                    current,
                    actor.id,
                    { solved: !source.solved },
                    actor.name +
                      (source.solved
                        ? " · resolução do Enigma desfeita."
                        : " · Enigma de Medo resolvido."),
                  );
                }),
              )
            }
          >
            <Eye size={15} />{" "}
            {actor.solved ? "Desfazer resolução" : "Resolver Enigma"}
          </Button>
        )}
      </div>
      {actor.conditions.length > 0 && (
        <ul className="combat-conditions">
          {actor.conditions.map((item) => (
            <li key={item.id}>
              <span>
                {item.name}
                {item.duration !== null && " · " + item.duration + " turno(s)"}
              </span>
              <button
                title={"Remover " + item.name}
                aria-label={"Remover " + item.name}
                onClick={() =>
                  safe(
                    change("Condição removida.", (current) =>
                      removeCondition(current, actor.id, item.id),
                    ),
                  )
                }
              >
                <X size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Fields title="Ações e ataques" open>
        <div className="actions">
          <Button
            onClick={() =>
              setAction({
                kind: "roll",
                title: "Rolar ataque",
                formula: "1d20",
                mode: "highest",
              })
            }
          >
            <Swords size={15} /> Rolar ataque
          </Button>
          <Button
            onClick={() =>
              setAction({
                kind: "roll",
                title: "Rolar dano",
                formula: "1d6",
                mode: "sum",
              })
            }
          >
            <Dices size={15} /> Rolar dano
          </Button>
        </div>
        {actor.attacks.length > 0 && (
          <ul className="ability-list">
            {actor.attacks
              .filter((item) => isEffective(actor, item))
              .map((item) => (
                <li key={item.id}>
                  <strong>{item.name}</strong>
                  <p>
                    {item.description}
                    {item.test && " · " + item.test}
                    {item.difficulty !== null && " DT " + item.difficulty}
                  </p>
                  <div className="actions">
                    {item.attack && (
                      <Button
                        onClick={() =>
                          setAction({
                            kind: "roll",
                            title: "Ataque · " + item.name,
                            formula: item.attack,
                            mode: "highest",
                          })
                        }
                      >
                        <Dices size={14} /> Ataque
                      </Button>
                    )}
                    {item.damage && (
                      <Button
                        onClick={() =>
                          setAction({
                            kind: "roll",
                            title: "Dano · " + item.name,
                            formula: item.damage,
                            mode: "sum",
                          })
                        }
                      >
                        <Dices size={14} /> Dano
                      </Button>
                    )}
                  </div>
                </li>
              ))}
          </ul>
        )}
      </Fields>
      <Fields title="Habilidades" open={actor.abilities.length > 0}>
        <Button onClick={() => setAction({ kind: "ability" })}>
          <Plus size={15} /> Nova habilidade
        </Button>
        <ul className="ability-list">
          {actor.abilities.map((item) => {
            const available = item.enabled && isEffective(actor, item);
            return (
              <li key={item.id}>
                <strong>{item.name}</strong>
                <p>
                  {timing[item.timing]}
                  {!available && " · Desativada"}
                </p>
                {item.description && <p>{item.description}</p>}
                <div className="actions">
                  <Button
                    disabled={!available}
                    aria-label={"Ativar " + item.name}
                    onClick={() => setAction({ kind: "trigger", value: item })}
                  >
                    Ativar
                  </Button>
                  <Button
                    aria-label={"Editar " + item.name}
                    onClick={() => setAction({ kind: "ability", value: item })}
                  >
                    Editar
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </Fields>
      {(actor.enigma || actor.reference) && (
        <Fields title="Referência do mestre">
          <DataRows
            rows={[
              ["Enigma", actor.enigma],
              ["Notas da ficha", actor.reference],
            ]}
          />
        </Fields>
      )}
      {action?.kind === "resource" && (
        <Dialog
          title={
            action.sign === 1
              ? "Recuperar " + resourceLabels[action.key]
              : costs[action.key]
          }
          close={close}
        >
          <EditForm
            submitLabel="Aplicar"
            close={close}
            save={(data) => {
              const value = numberField(data, "value");
              if (!value || !Number.isSafeInteger(value) || value < 1)
                throw new Error(
                  "Informe uma quantidade inteira maior que zero.",
                );
              return change("Recurso ajustado.", (current) =>
                changeActor(current, actor.id, {
                  kind: "resource",
                  resource: action.key,
                  delta: value * action.sign,
                }),
              );
            }}
          >
            <TextField
              name="value"
              type="number"
              min={1}
              defaultValue={1}
              label="Quantidade"
              required
              autoFocus
            />
          </EditForm>
        </Dialog>
      )}
      {action?.kind === "override" && (
        <ResourceOverride
          actor={actor}
          close={close}
          save={(resources) =>
            change("Recursos ajustados.", (current) =>
              editActor(
                current,
                actor.id,
                { resources },
                actor.name + " · recursos ajustados manualmente.",
              ),
            )
          }
        />
      )}
      {action?.kind === "condition" && (
        <Dialog title="Aplicar condição" close={close}>
          <EditForm
            submitLabel="Aplicar"
            close={close}
            save={(data) => {
              const name = field(data, "name");
              if (!name) throw new Error("Informe a condição.");
              return change("Condição aplicada.", (current) =>
                changeActor(current, actor.id, {
                  kind: "condition",
                  name,
                  duration: numberField(data, "duration"),
                }),
              );
            }}
          >
            <TextField
              name="name"
              label="Nome da condição"
              required
              maxLength={120}
              autoFocus
            />
            <TextField
              name="duration"
              label="Duração em turnos do participante"
              type="number"
              min={1}
              placeholder="Permanente"
            />
          </EditForm>
        </Dialog>
      )}
      {action?.kind === "phase" && (
        <Dialog title="Fase de combate" close={close}>
          <EditForm
            submitLabel="Salvar fase"
            close={close}
            save={(data) => {
              const phase = field(data, "phase");
              return change("Fase atualizada.", (current) =>
                editActor(
                  current,
                  actor.id,
                  { phase },
                  actor.name + " · fase " + (phase || "limpa") + ".",
                ),
              );
            }}
          >
            <TextField
              name="phase"
              label="Fase atual"
              list="combat-phase-options"
              maxLength={120}
              defaultValue={actor.phase}
              autoFocus
            />
            <datalist id="combat-phase-options">
              {actor.phases.map((phase, index) => (
                <option key={index} value={phase} />
              ))}
            </datalist>
          </EditForm>
        </Dialog>
      )}
      {action?.kind === "ability" && (
        <AbilityForm choice={action.value} close={close} save={addAbility} />
      )}
      {action?.kind === "trigger" && (
        <Dialog title={"Ativar " + action.value.name} close={close}>
          <EditForm
            close={close}
            submitLabel="Ativar"
            save={(data) =>
              change("Habilidade ativada.", (current) =>
                triggerAbility(
                  current,
                  actor.id,
                  action.value.id,
                  field(data, "target"),
                ),
              )
            }
          >
            <TextSelect name="target" label="Alvo" defaultValue={actor.id}>
              {combat.frame.participants.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </TextSelect>
          </EditForm>
        </Dialog>
      )}
      {action?.kind === "roll" && (
        <CombatRollForm
          title={action.title}
          formula={action.formula}
          mode={action.mode}
          close={close}
          save={(expression, mode, secret) =>
            change("Rolagem registrada.", (current) =>
              rollCombat(
                current,
                actor.id,
                expression,
                mode,
                action.title,
                secret,
              ),
            )
          }
        />
      )}
    </section>
  );
}
