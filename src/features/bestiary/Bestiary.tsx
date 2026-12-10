import { unlinkNarrativeRecord } from "../../domain/narrativeLinks";
import { useState } from "react";
import { Eye, Skull, Trash2 } from "lucide-react";
import { matches, TextSelect } from "../../components/shared/forms";
import { Button } from "../../components/ui/button";
import { makeId, type Campaign } from "../../domain/campaign";
import {
  attributes,
  creatureSchema,
  effectiveCreature,
  type Creature,
  type Attribute,
} from "../../domain/sheets";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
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
import { CreatureEditor } from "./CreatureEditor";

export function Bestiary() {
  const campaign = useCampaign();
  return campaign ? (
    <Creatures key={campaign.id} campaign={campaign} />
  ) : (
    <div className="page-stack">
      <ModuleHeading title="Bestiário" label="Registros" icon={Skull} />
      <CampaignRequired />
    </div>
  );
}
function Creatures({ campaign }: { campaign: Campaign }) {
  const [search, setSearch] = useState("");
  const [element, setElement] = useState("");
  const [editor, setEditor] = useState<{
    creature: Creature;
    existing: boolean;
  }>();
  const [deleting, setDeleting] = useState<Creature>();
  const update = useWorkspace((state) => state.update);
  const elements = [
    ...new Set(campaign.creatures.flatMap((creature) => creature.elements)),
  ];
  const filtered = campaign.creatures.filter(
    (creature) =>
      matches(search, creature.name, creature.description) &&
      (!element || creature.elements.includes(element)),
  );
  return (
    <div className="page-stack">
      <ModuleHeading
        title="Bestiário"
        label="Registros"
        icon={Skull}
        action="Nova criatura"
        add={() =>
          setEditor({
            existing: false,
            creature: creatureSchema.parse({
              id: makeId(),
              name: "Nova criatura",
              vd: null,
              hp: null,
              defense: null,
              elements: [],
              description: "",
            }),
          })
        }
      />
      <div className="filter-bar">
        <SearchField
          label="Buscar criaturas"
          value={search}
          change={setSearch}
        />
        <TextSelect
          label="Elemento"
          value={element}
          onChange={(event) => setElement(event.target.value)}
        >
          <option value="">Todos</option>
          {elements.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </TextSelect>
      </div>
      <div className="sheet-list">
        {filtered.map((creature) => (
          <CreatureCard
            key={creature.id}
            creature={creature}
            edit={() => setEditor({ creature, existing: true })}
            remove={() => setDeleting(creature)}
            toggle={() =>
              safe(
                update(campaign.id, (current) => ({
                  creatures: current.creatures.map((item) =>
                    item.id === creature.id
                      ? { ...item, solved: !item.solved }
                      : item,
                  ),
                })),
              )
            }
          />
        ))}
      </div>
      {!filtered.length && <NoRecords text="Nenhuma criatura encontrada." />}
      {editor && (
        <CreatureEditor
          creature={editor.creature}
          existing={editor.existing}
          close={() => setEditor(undefined)}
          save={(creature) =>
            update(
              campaign.id,
              (current) => ({
                creatures: putById(
                  current.creatures,
                  creature,
                  editor.existing,
                ),
              }),
              "Criatura salva.",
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
                ...unlinkNarrativeRecord(current, "creatureIds", deleting.id),
                creatures: current.creatures.filter(
                  (creature) => creature.id !== deleting.id,
                ),
              }),
              "Criatura excluída.",
            )
          }
        />
      )}
    </div>
  );
}

function CreatureCard({
  creature,
  edit,
  remove,
  toggle,
}: {
  creature: Creature;
  edit: () => void;
  remove: () => void;
  toggle: () => void;
}) {
  const active = effectiveCreature(creature);
  return (
    <article className="panel panel-section sheet-card">
      <header className="sheet-header">
        <Portrait
          image={creature.portrait}
          name={creature.name}
          fallback={Skull}
        />
        <div className="sheet-heading">
          <p className="eyebrow">
            {[
              creature.homebrew ? "Homebrew" : "",
              creature.narrative ? "Ameaça narrativa" : "",
              ...creature.elements,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <h2>{creature.name}</h2>
        </div>
        <div className="actions">
          <EditButton name={creature.name} onClick={edit} />
          <Button
            size="icon"
            variant="ghost"
            title="Excluir"
            aria-label={"Excluir " + creature.name}
            onClick={remove}
          >
            <Trash2 size={15} />
          </Button>
        </div>
      </header>
      {creature.description && (
        <p className="sheet-description">{creature.description}</p>
      )}
      <DataRows
        rows={[
          ["VD", creature.vd],
          ["PV de referência", creature.hp],
          ["Defesa", creature.defense],
          ["Deslocamento (m)", creature.movement],
        ]}
      />
      {creature.enigma && (
        <div className="enigma-control">
          <div>
            <strong>Enigma de Medo</strong>
            <p>{creature.solved ? "Resolvido" : "Ativo"}</p>
          </div>
          <Button onClick={toggle}>
            <Eye size={15} />
            {creature.solved ? "Desfazer resolução" : "Resolver Enigma"}
          </Button>
        </div>
      )}
      <Fields title="Ficha da criatura" open={active.actions.length > 0}>
        <DataRows
          rows={[
            ...(Object.keys(attributes) as Attribute[]).map(
              (key): [string, number | null] => [
                attributes[key],
                creature.attributes[key],
              ],
            ),
            ["Perícias", creature.skills],
            ["Presença perturbadora", creature.disturbing],
            [
              "Resistências ativas",
              active.resistances
                .map((item) => item.type + " " + item.value)
                .join(", "),
            ],
            ["Vulnerabilidades", creature.vulnerabilities.join(", ")],
            ["Imunidades", creature.immunities.join(", ")],
            ["Habilidades especiais", creature.special],
            ["Enigma de Medo", creature.enigma],
            ["Comportamento", creature.behavior],
            ["Manifestação", creature.manifestation],
            ["Estratégia", creature.strategy],
            ["Fases de combate", creature.phases],
          ]}
        />
        {active.actions.length > 0 && (
          <ul className="ability-list">
            {active.actions.map((action, index) => (
              <li key={index}>
                <strong>{action.name}</strong>
                <DataRows
                  rows={[
                    ["Ataque", action.attack],
                    ["Dano", action.damage],
                    ["Teste", action.test],
                    ["DT", action.difficulty],
                  ]}
                />
                <p>{action.description}</p>
              </li>
            ))}
          </ul>
        )}
        {active.passives.length > 0 && (
          <ul className="ability-list">
            {active.passives.map((passive, index) => (
              <li key={index}>
                <strong>{passive.name}</strong>
                <p>{passive.description}</p>
                <DataRows
                  rows={[
                    [
                      "Momento",
                      passive.timing === "start"
                        ? "Início do turno"
                        : passive.timing === "end"
                          ? "Fim do turno"
                          : null,
                    ],
                    [
                      "Recuperação",
                      passive.heal === null ? null : passive.heal + " PV",
                    ],
                  ]}
                />
              </li>
            ))}
          </ul>
        )}
        {creature.details &&
          active.actions.length === 0 &&
          !creature.enigma && (
            <DataRows rows={[["Referência", creature.details]]} />
          )}
      </Fields>
    </article>
  );
}
