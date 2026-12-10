import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import {
  Check,
  EditForm,
  field,
  lines,
  numberField,
  TextArea,
  TextField,
  TextSelect,
} from "../../components/shared/forms";
import { makeId } from "../../domain/campaign";
import { creatureSchema, type Creature } from "../../domain/sheets";
import { AttributeFields, Fields, readAttributes } from "../sheets/shared";

const rows = <T,>(values: T[]) =>
  values.map((value) => ({ key: makeId(), value }));
const freeText = [
  ["description", "Descrição"],
  ["skills", "Perícias"],
  ["disturbing", "Presença perturbadora"],
  ["special", "Habilidades especiais"],
  ["enigma", "Enigma de Medo"],
  ["behavior", "Comportamento"],
  ["manifestation", "Condições de manifestação"],
  ["strategy", "Estratégia do mestre"],
  ["phases", "Fases de combate"],
  ["details", "Anotações de referência"],
] as const;
const statFields = [
  ["vd", "VD"],
  ["hp", "PV de referência"],
  ["defense", "Defesa"],
  ["movement", "Deslocamento (m)"],
] as const;

export function CreatureEditor({
  creature,
  existing,
  close,
  save,
}: {
  creature: Creature;
  existing: boolean;
  close: () => void;
  save: (creature: Creature) => Promise<void>;
}) {
  const [actions, setActions] = useState(() => rows(creature.actions));
  const [passives, setPassives] = useState(() => rows(creature.passives));
  const [resistances, setResistances] = useState(() =>
    rows(creature.resistances),
  );

  return (
    <Dialog
      title={existing ? "Editar " + creature.name : "Nova criatura"}
      close={close}
    >
      <EditForm
        image={{ value: creature.portrait }}
        close={close}
        submitLabel="Salvar criatura"
        save={(data, portrait) =>
          save(
            creatureSchema.parse({
              ...creature,
              name: field(data, "name"),
              portrait,
              homebrew: data.has("homebrew"),
              narrative: data.has("narrative"),
              ...Object.fromEntries(
                statFields.map(([key]) => [key, numberField(data, key)]),
              ),
              ...Object.fromEntries(
                freeText.map(([key]) => [key, field(data, key)]),
              ),
              attributes: readAttributes(data),
              elements: [
                field(data, "element"),
                ...lines(field(data, "elements")),
              ].filter(Boolean),
              vulnerabilities: lines(field(data, "vulnerabilities")),
              immunities: lines(field(data, "immunities")),
              actions: actions.map(({ key }) => ({
                name: field(data, key + "-name"),
                description: field(data, key + "-description"),
                attack: field(data, key + "-attack"),
                damage: field(data, key + "-damage"),
                test: field(data, key + "-test"),
                difficulty: numberField(data, key + "-difficulty"),
                disabledWhenSolved: data.has(key + "-disabled"),
              })),
              passives: passives.map(({ key }) => ({
                name: field(data, key + "-name"),
                description: field(data, key + "-description"),
                timing: field(data, key + "-timing"),
                heal: numberField(data, key + "-heal"),
                disabledWhenSolved: data.has(key + "-disabled"),
              })),
              resistances: resistances.map(({ key }) => ({
                type: field(data, key + "-type"),
                value: numberField(data, key + "-value"),
                disabledWhenSolved: data.has(key + "-disabled"),
              })),
            }),
          )
        }
      >
        <TextField
          label="Nome"
          name="name"
          defaultValue={creature.name}
          required
          maxLength={120}
          autoFocus
        />
        <div className="actions">
          <Check
            label="Homebrew / conteúdo não oficial"
            name="homebrew"
            defaultChecked={creature.homebrew}
          />
          <Check
            label="Ameaça narrativa"
            name="narrative"
            defaultChecked={creature.narrative}
          />
        </div>
        <Fields title="Estatísticas e elementos" open>
          <div className="form-grid">
            {statFields.map(([key, label]) => (
              <TextField
                key={key}
                label={label}
                name={key}
                type="number"
                min={0}
                step={key === "movement" ? "any" : "1"}
                defaultValue={creature[key] ?? undefined}
              />
            ))}
          </div>
          <TextField
            label="Elemento principal"
            name="element"
            defaultValue={creature.elements[0]}
          />
          <TextArea
            label="Elementos secundários (um por linha)"
            name="elements"
            defaultValue={creature.elements.slice(1).join("\n")}
          />
          <AttributeFields scores={creature.attributes} />
        </Fields>
        <Fields title="Ações e ataques" open>
          {actions.map(({ key, value }) => (
            <fieldset className="stack" key={key}>
              <legend>Ação</legend>
              <TextField
                label="Nome da ação"
                name={key + "-name"}
                defaultValue={value.name}
                required
                maxLength={120}
              />
              <div className="form-grid">
                <TextField
                  label="Rolagem de ataque"
                  name={key + "-attack"}
                  defaultValue={value.attack}
                  placeholder="3d20+10"
                />
                <TextField
                  label="Rolagem de dano"
                  name={key + "-damage"}
                  defaultValue={value.damage}
                  placeholder="2d8+5"
                />
                <TextField
                  label="Teste sugerido"
                  name={key + "-test"}
                  defaultValue={value.test}
                />
                <TextField
                  label="DT"
                  name={key + "-difficulty"}
                  type="number"
                  min={0}
                  defaultValue={value.difficulty ?? undefined}
                />
              </div>
              <TextArea
                label="Efeito e condições"
                name={key + "-description"}
                defaultValue={value.description}
              />
              <EffectToggle
                row={key}
                value={value.disabledWhenSolved}
                remove={() =>
                  setActions((current) =>
                    current.filter((item) => item.key !== key),
                  )
                }
              />
            </fieldset>
          ))}
          <Button
            onClick={() =>
              setActions((current) => [
                ...current,
                ...rows([
                  {
                    name: "",
                    description: "",
                    attack: "",
                    damage: "",
                    test: "",
                    difficulty: null,
                    disabledWhenSolved: false,
                  },
                ]),
              ])
            }
          >
            <Plus size={15} /> Adicionar ação
          </Button>
        </Fields>
        <Fields title="Habilidades passivas">
          {passives.map(({ key, value }) => (
            <fieldset className="stack" key={key}>
              <legend>Passiva</legend>
              <TextField
                label="Nome da passiva"
                name={key + "-name"}
                required
                maxLength={120}
                defaultValue={value.name}
              />
              <div className="form-grid">
                <TextSelect
                  label="Momento de aplicação"
                  name={key + "-timing"}
                  defaultValue={value.timing}
                >
                  <option value="manual">Manual</option>
                  <option value="start">Início do turno</option>
                  <option value="end">Fim do turno</option>
                </TextSelect>
                <TextField
                  label="Recuperação de PV"
                  name={key + "-heal"}
                  type="number"
                  min={0}
                  defaultValue={value.heal ?? undefined}
                />
              </div>
              <TextArea
                label="Efeito da passiva"
                name={key + "-description"}
                defaultValue={value.description}
              />
              <EffectToggle
                row={key}
                value={value.disabledWhenSolved}
                remove={() =>
                  setPassives((current) =>
                    current.filter((item) => item.key !== key),
                  )
                }
              />
            </fieldset>
          ))}
          <Button
            onClick={() =>
              setPassives((current) => [
                ...current,
                {
                  key: makeId(),
                  value: {
                    name: "",
                    description: "",
                    timing: "manual",
                    heal: null,
                    disabledWhenSolved: false,
                  },
                },
              ])
            }
          >
            <Plus size={15} /> Adicionar passiva
          </Button>
        </Fields>
        <Fields title="Resistências, vulnerabilidades e imunidades">
          {resistances.map(({ key, value }) => (
            <fieldset className="stack" key={key}>
              <legend>Resistência</legend>
              <div className="form-grid">
                <TextField
                  label="Tipo da resistência"
                  name={key + "-type"}
                  defaultValue={value.type}
                  required
                  maxLength={120}
                />
                <TextField
                  label="Valor da resistência"
                  name={key + "-value"}
                  type="number"
                  min={0}
                  defaultValue={value.value}
                  required
                />
              </div>
              <EffectToggle
                row={key}
                value={value.disabledWhenSolved}
                remove={() =>
                  setResistances((current) =>
                    current.filter((item) => item.key !== key),
                  )
                }
              />
            </fieldset>
          ))}
          <Button
            onClick={() =>
              setResistances((current) => [
                ...current,
                ...rows([{ type: "", value: 0, disabledWhenSolved: false }]),
              ])
            }
          >
            <Plus size={15} /> Adicionar resistência
          </Button>
          <TextArea
            label="Vulnerabilidades (uma por linha)"
            name="vulnerabilities"
            defaultValue={creature.vulnerabilities.join("\n")}
          />
          <TextArea
            label="Imunidades (uma por linha)"
            name="immunities"
            defaultValue={creature.immunities.join("\n")}
          />
        </Fields>
        <Fields title="Enigma, manifestações e fases">
          {freeText.map(([key, label]) => (
            <TextArea
              key={key}
              label={label}
              name={key}
              defaultValue={creature[key]}
            />
          ))}
        </Fields>
      </EditForm>
    </Dialog>
  );
}

function EffectToggle({
  row,
  value,
  remove,
}: {
  row: string;
  value: boolean;
  remove: () => void;
}) {
  return (
    <div className="actions spread">
      <Check
        label="Desativar quando o Enigma for resolvido"
        name={row + "-disabled"}
        defaultChecked={value}
      />
      <Button size="icon" aria-label="Remover efeito" onClick={remove}>
        <Trash2 size={15} />
      </Button>
    </div>
  );
}
