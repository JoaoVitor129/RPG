import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import {
  EditForm,
  field,
  lines,
  numberField,
  TextArea,
  TextField,
  TextSelect,
} from "../../components/shared/forms";
import { makeId } from "../../domain/campaign";
import {
  agentSchema,
  attributes,
  type Agent,
  type Attribute,
  type Skill,
} from "../../domain/sheets";
import { AttributeFields, Fields, readAttributes } from "../sheets/shared";

export const resources = { hp: "PV", effort: "PE", sanity: "SAN" } as const;
const generalText = [
  ["origin", "Origem"],
  ["className", "Classe"],
  ["path", "Trilha"],
  ["rank", "Patente"],
  ["affinity", "Afinidade elemental"],
] as const;
const longText = [
  ["background", "Histórico"],
  ["personality", "Personalidade"],
  ["goals", "Objetivos"],
  ["powers", "Poderes"],
  ["abilities", "Habilidades"],
  ["rituals", "Rituais"],
  ["weapons", "Armas"],
  ["protections", "Proteções"],
  ["equipment", "Equipamentos"],
  ["notes", "Anotações"],
] as const;
export const numeric = [
  ["defense", "Defesa"],
  ["dodge", "Esquiva"],
  ["block", "Bloqueio"],
  ["movement", "Deslocamento (m)"],
  ["effortLimit", "Limite de PE por turno"],
] as const;
export const agentTextFields = [...generalText, ...longText];
const resourceKeys = Object.keys(resources) as (keyof typeof resources)[];

export function AgentEditor({
  agent,
  close,
  save,
  existing,
}: {
  agent: Agent;
  close: () => void;
  save: (agent: Agent) => Promise<void>;
  existing: boolean;
}) {
  const [skills, setSkills] = useState(agent.skills);
  function addSkill() {
    setSkills((current) => [
      ...current,
      { id: makeId(), name: "", attribute: "agi", bonus: 0 },
    ]);
  }
  function readResource(form: FormData, key: keyof typeof resources) {
    const max = numberField(form, key + "-max");
    const current = numberField(form, key + "-current");
    if (max === null && current === null) return null;
    if (max === null || current === null || current > max)
      throw new Error(
        `Preencha o valor atual e o máximo de ${resources[key]}. O atual deve respeitar o máximo.`,
      );
    return { current, max };
  }
  return (
    <Dialog
      title={existing ? "Editar " + agent.name : "Novo agente"}
      close={close}
    >
      <EditForm
        image={{ value: agent.portrait }}
        close={close}
        submitLabel="Salvar agente"
        save={async (data, portrait) => {
          const entry = agentSchema.parse({
            ...agent,
            name: field(data, "name"),
            nex: numberField(data, "nex"),
            age: numberField(data, "age"),
            portrait,
            ...Object.fromEntries(
              agentTextFields.map(([key]) => [key, field(data, key)]),
            ),
            ...Object.fromEntries(
              numeric.map(([key]) => [key, numberField(data, key)]),
            ),
            ...Object.fromEntries(
              resourceKeys.map((key) => [key, readResource(data, key)]),
            ),
            attributes: readAttributes(data),
            conditions: lines(field(data, "conditions")),
            skills: skills.map((skill) => ({
              id: skill.id,
              name: field(data, "name-" + skill.id),
              attribute: field(data, "attribute-" + skill.id),
              bonus: numberField(data, "bonus-" + skill.id),
            })),
          });
          await save(entry);
        }}
      >
        <div className="form-grid">
          <TextField
            label="Nome"
            name="name"
            required
            maxLength={120}
            defaultValue={agent.name}
            autoFocus
          />
          <TextField
            label="NEX (%)"
            name="nex"
            type="number"
            min={0}
            max={100}
            required
            defaultValue={agent.nex}
          />
        </div>
        <Fields title="Identidade" open>
          <div className="form-grid">
            <TextField
              label="Idade"
              name="age"
              type="number"
              min={0}
              defaultValue={agent.age ?? undefined}
            />
            {generalText.map(([key, label]) => (
              <TextField
                key={key}
                label={label}
                name={key}
                defaultValue={agent[key]}
              />
            ))}
          </div>
        </Fields>
        <Fields title="Atributos" open>
          <AttributeFields scores={agent.attributes} />
        </Fields>
        <Fields title="Recursos e defesa" open>
          <div className="resource-fields">
            {resourceKeys.map((key) => (
              <fieldset key={key} className="form-grid">
                <legend>{resources[key]}</legend>
                <TextField
                  label={resources[key] + " atual"}
                  name={key + "-current"}
                  type="number"
                  min={0}
                  defaultValue={agent[key]?.current}
                />
                <TextField
                  label={resources[key] + " máximo"}
                  name={key + "-max"}
                  type="number"
                  min={0}
                  defaultValue={agent[key]?.max}
                />
              </fieldset>
            ))}
          </div>
          <div className="form-grid">
            {numeric.map(([key, label]) => (
              <TextField
                key={key}
                label={label}
                name={key}
                type="number"
                min={0}
                step={key === "movement" ? "any" : "1"}
                defaultValue={agent[key] ?? undefined}
              />
            ))}
          </div>
        </Fields>
        <Fields title="Perícias" open>
          {skills.map((skill) => (
            <SkillFields
              key={skill.id}
              skill={skill}
              remove={() =>
                setSkills((items) =>
                  items.filter((item) => item.id !== skill.id),
                )
              }
            />
          ))}
          <Button onClick={addSkill}>
            <Plus size={15} /> Adicionar perícia
          </Button>
        </Fields>
        <Fields title="Histórico, condições e arsenal">
          <TextArea
            label="Condições (uma por linha)"
            name="conditions"
            defaultValue={agent.conditions.join("\n")}
          />
          {longText.map(([key, label]) => (
            <TextArea
              key={key}
              label={label}
              name={key}
              defaultValue={agent[key]}
            />
          ))}
        </Fields>
      </EditForm>
    </Dialog>
  );
}
function SkillFields({ skill, remove }: { skill: Skill; remove: () => void }) {
  return (
    <fieldset className="field-row">
      <legend>Perícia</legend>
      <TextField
        label="Nome da perícia"
        name={"name-" + skill.id}
        defaultValue={skill.name}
        required
        maxLength={120}
      />
      <TextSelect
        label="Atributo-base"
        name={"attribute-" + skill.id}
        defaultValue={skill.attribute}
      >
        {Object.keys(attributes).map((key) => (
          <option key={key} value={key}>
            {attributes[key as Attribute]}
          </option>
        ))}
      </TextSelect>
      <TextField
        label="Bônus da perícia"
        name={"bonus-" + skill.id}
        type="number"
        min={-9999}
        max={9999}
        defaultValue={skill.bonus}
        required
      />
      <Button size="icon" aria-label="Remover perícia" onClick={remove}>
        <Trash2 size={15} />
      </Button>
    </fieldset>
  );
}
