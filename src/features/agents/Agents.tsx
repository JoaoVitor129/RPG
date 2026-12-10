import { unlinkNarrativeRecord } from "../../domain/narrativeLinks";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Copy,
  Dices,
  Minus,
  Plus,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import { Dialog } from "../../components/ui/dialog";
import { Button } from "../../components/ui/button";
import {
  EditForm,
  field,
  matches,
  numberField,
  TextField,
} from "../../components/shared/forms";
import { makeId, type Campaign } from "../../domain/campaign";
import {
  agentSchema,
  attributes,
  changeResource,
  type Agent,
  type Attribute,
  type Skill,
} from "../../domain/sheets";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import { DiceForm } from "../records/DiceForm";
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
import { putById } from "../sheets/changes";
import {
  AgentEditor,
  agentTextFields,
  numeric,
  resources,
} from "./AgentEditor";

type Resource = keyof typeof resources;
const spend = {
  hp: "Aplicar dano",
  effort: "Gastar PE",
  sanity: "Aplicar dano mental",
} as const;

export function Agents() {
  const campaign = useCampaign();
  return campaign ? (
    <Roster key={campaign.id} campaign={campaign} />
  ) : (
    <div className="page-stack">
      <ModuleHeading title="Agentes" label="Registros" icon={Users} />
      <CampaignRequired />
    </div>
  );
}
function Roster({ campaign }: { campaign: Campaign }) {
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<{ agent: Agent; existing: boolean }>();
  const [deleting, setDeleting] = useState<Agent>();
  const update = useWorkspace((state) => state.update);
  const filtered = campaign.agents.filter((agent) =>
    matches(search, agent.name, agent.className, agent.origin),
  );
  return (
    <div className="page-stack">
      <ModuleHeading
        title="Agentes"
        label="Registros"
        icon={Users}
        action="Novo agente"
        add={() =>
          setEditor({
            existing: false,
            agent: agentSchema.parse({
              id: makeId(),
              name: "Novo agente",
              nex: 0,
              hp: null,
              effort: null,
              sanity: null,
            }),
          })
        }
      />
      <SearchField label="Buscar agentes" value={search} change={setSearch} />
      <div className="sheet-list">
        {filtered.map((agent) => (
          <AgentSheet
            key={agent.id}
            agent={agent}
            campaign={campaign}
            edit={() => setEditor({ agent, existing: true })}
            remove={() => setDeleting(agent)}
            duplicate={() =>
              safe(
                update(
                  campaign.id,
                  (current) => {
                    const source = current.agents.find(
                      (item) => item.id === agent.id,
                    );
                    if (!source) throw new Error("Agente não encontrado.");
                    const copy = {
                      ...source,
                      id: makeId(),
                      name: source.name.slice(0, 112) + " (cópia)",
                    };
                    return { agents: [...current.agents, copy] };
                  },
                  "Agente duplicado.",
                ),
              )
            }
          />
        ))}
      </div>
      {!filtered.length && <NoRecords text="Nenhum agente encontrado." />}
      {editor && (
        <AgentEditor
          agent={editor.agent}
          existing={editor.existing}
          close={() => setEditor(undefined)}
          save={(agent) =>
            update(
              campaign.id,
              (current) => ({
                agents: putById(current.agents, agent, editor.existing),
              }),
              "Ficha do agente salva.",
            )
          }
        />
      )}
      {deleting && (
        <DeleteDialog
          name={deleting.name}
          close={() => setDeleting(undefined)}
          remove={() =>
            update(
              campaign.id,
              (current) => ({
                ...unlinkNarrativeRecord(current, "agentIds", deleting.id),
                agents: current.agents.filter(
                  (item) => item.id !== deleting.id,
                ),
                items: current.items.map((item) =>
                  item.ownerId === deleting.id
                    ? { ...item, ownerId: null, equipped: false }
                    : item,
                ),
              }),
              "Agente excluído. Itens vinculados voltaram ao estoque do grupo.",
            )
          }
        />
      )}
    </div>
  );
}

function AgentSheet({
  agent,
  campaign,
  edit,
  remove,
  duplicate,
}: {
  agent: Agent;
  campaign: Campaign;
  edit: () => void;
  remove: () => void;
  duplicate: () => void;
}) {
  const [roll, setRoll] = useState<Skill>();
  const [adjust, setAdjust] = useState<{ key: Resource; sign: 1 | -1 }>();
  const [condition, setCondition] = useState(false);
  const update = useWorkspace((state) => state.update);
  const owned = campaign.items.filter((item) => item.ownerId === agent.id);
  const change = (fn: (agent: Agent) => Agent, notice: string) =>
    update(
      campaign.id,
      (current) => {
        if (!current.agents.some((item) => item.id === agent.id))
          throw new Error("Agente não encontrado.");
        return {
          agents: current.agents.map((item) =>
            item.id === agent.id ? fn(item) : item,
          ),
        };
      },
      notice,
    );

  return (
    <article className="panel panel-section sheet-card">
      <header className="sheet-header">
        <Portrait
          image={agent.portrait}
          name={agent.name}
          fallback={UserRound}
        />
        <div className="sheet-heading">
          <p className="eyebrow">
            NEX {agent.nex}%{agent.className && " · " + agent.className}
          </p>
          <h2>{agent.name}</h2>
        </div>
        <div className="actions">
          <EditButton name={agent.name} onClick={edit} />
          <Button
            size="icon"
            title="Duplicar"
            aria-label={"Duplicar " + agent.name}
            onClick={duplicate}
          >
            <Copy size={15} />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            title="Excluir"
            aria-label={"Excluir " + agent.name}
            onClick={remove}
          >
            <Trash2 size={15} />
          </Button>
        </div>
      </header>
      <div className="sheet-resources">
        {(Object.keys(resources) as Resource[]).map((key) => {
          const value = agent[key];
          return (
            <div key={key} className={"resource-tile " + key}>
              <div>
                <strong>{resources[key]}</strong>
                <span>
                  {value ? value.current + "/" + value.max : "A definir"}
                </span>
              </div>
              <progress
                aria-label={resources[key]}
                max={value?.max || 1}
                value={value?.current ?? 0}
              />
              {value && (
                <div className="actions">
                  <Button
                    size="icon"
                    aria-label={spend[key]}
                    title={spend[key]}
                    onClick={() => setAdjust({ key, sign: -1 })}
                  >
                    <Minus size={15} />
                  </Button>
                  <Button
                    size="icon"
                    aria-label={"Recuperar " + resources[key]}
                    title={"Recuperar " + resources[key]}
                    onClick={() => setAdjust({ key, sign: 1 })}
                  >
                    <Plus size={15} />
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="attribute-strip">
        {(Object.keys(attributes) as Attribute[]).map((key) => (
          <div key={key} title={attributes[key]}>
            <span>{key.toUpperCase()}</span>
            <strong>{agent.attributes[key] ?? "—"}</strong>
          </div>
        ))}
      </div>
      <div className="condition-row">
        <Button variant="ghost" onClick={() => setCondition(true)}>
          <Plus size={14} /> Condição
        </Button>
        {agent.conditions.map((item, index) => (
          <button
            key={index}
            className="condition-tag"
            title={"Remover " + item}
            onClick={() =>
              safe(
                change(
                  (current) => ({
                    ...current,
                    conditions: current.conditions.filter(
                      (_, i) => i !== index,
                    ),
                  }),
                  "Condição removida.",
                ),
              )
            }
          >
            {item} ×
          </button>
        ))}
      </div>
      <Fields title="Ficha, perícias e inventário">
        <DataRows
          rows={[
            ["Idade", agent.age],
            ...agentTextFields.map(([key, label]): [string, string] => [
              label,
              agent[key],
            ]),
            ...numeric.map(([key, label]): [string, number | null] => [
              label,
              agent[key],
            ]),
          ]}
        />
        <div className="skill-list">
          {agent.skills.map((skill) => (
            <Button key={skill.id} onClick={() => setRoll(skill)}>
              <Dices size={15} /> Rolar {skill.name} (
              {skill.bonus >= 0 ? "+" : ""}
              {skill.bonus})
            </Button>
          ))}
        </div>
        {owned.length > 0 && (
          <DataRows
            rows={[
              [
                "Inventário vinculado",
                owned
                  .map((item) => item.quantity + "× " + item.name)
                  .join(", "),
              ],
            ]}
          />
        )}
        <Link
          className="section-link"
          to={"/inventario?agent=" + encodeURIComponent(agent.id)}
        >
          Abrir inventário
        </Link>
      </Fields>
      {roll && (
        <Dialog
          title={"Teste de " + roll.name}
          close={() => setRoll(undefined)}
        >
          <DiceForm agent={agent} skill={roll} campaign={campaign} />
        </Dialog>
      )}
      {adjust && (
        <Dialog
          title={
            adjust.sign < 0
              ? spend[adjust.key]
              : "Recuperar " + resources[adjust.key]
          }
          close={() => setAdjust(undefined)}
        >
          <EditForm
            submitLabel="Aplicar"
            close={() => setAdjust(undefined)}
            save={async (data) => {
              const amount = numberField(data, "amount");
              if (!amount || !Number.isSafeInteger(amount) || amount < 1)
                throw new Error(
                  "Informe uma quantidade inteira maior que zero.",
                );
              await change(
                (current) =>
                  changeResource(current, adjust.key, amount * adjust.sign),
                "Recurso atualizado.",
              );
            }}
          >
            <TextField
              label="Quantidade"
              type="number"
              min={1}
              required
              name="amount"
              defaultValue={1}
              autoFocus
            />
          </EditForm>
        </Dialog>
      )}
      {condition && (
        <Dialog title="Adicionar condição" close={() => setCondition(false)}>
          <EditForm
            submitLabel="Adicionar"
            close={() => setCondition(false)}
            save={async (data) => {
              const item = field(data, "condition");
              if (!item) throw new Error("Informe a condição.");
              await change(
                (current) => ({
                  ...current,
                  conditions: current.conditions.includes(item)
                    ? current.conditions
                    : [...current.conditions, item],
                }),
                "Condição registrada.",
              );
            }}
          >
            <TextField
              label="Nome da condição"
              name="condition"
              required
              maxLength={100}
              autoFocus
            />
          </EditForm>
        </Dialog>
      )}
    </article>
  );
}
