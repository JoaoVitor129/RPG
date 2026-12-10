import { unlinkNarrativeRecord } from "../../domain/narrativeLinks";
import { useState } from "react";
import { Contact, Trash2, UserRound } from "lucide-react";
import { Dialog } from "../../components/ui/dialog";
import { Button } from "../../components/ui/button";
import {
  Check,
  EditForm,
  field,
  LinkOptions,
  matches,
  numberField,
  TextArea,
  TextField,
  TextSelect,
} from "../../components/shared/forms";
import { makeId, type Campaign } from "../../domain/campaign";
import {
  attributes,
  blankAttributes,
  npcSchema,
  npcStatuses,
  type Attribute,
  type Npc,
} from "../../domain/sheets";
import { useCampaign, useWorkspace } from "../../stores/workspace";
import {
  AttributeFields,
  CampaignRequired,
  DataRows,
  DeleteDialog,
  EditButton,
  Fields,
  ModuleHeading,
  NoRecords,
  Portrait,
  readAttributes,
  SearchField,
} from "../sheets/shared";
import { putById } from "../sheets/changes";

const details = [
  ["publicText", "Informações públicas"],
  ["secret", "Segredos e informações privadas"],
  ["personality", "Personalidade"],
  ["appearance", "Aparência"],
  ["motivation", "Motivação"],
  ["history", "História"],
  ["paranormal", "Conhecimento paranormal"],
  ["clues", "Pistas que pode fornecer"],
  ["relationships", "Relacionamentos"],
  ["dialogue", "Diálogos sugeridos"],
] as const;
const linked = (npc: Npc) =>
  Boolean(npc.clues || npc.evidenceIds.length || npc.sessionIds.length);

export function Npcs() {
  const campaign = useCampaign();
  return campaign ? (
    <NpcRecords key={campaign.id} campaign={campaign} />
  ) : (
    <div className="page-stack">
      <ModuleHeading title="NPCs" label="Registros" icon={Contact} />
      <CampaignRequired />
    </div>
  );
}
function NpcRecords({ campaign }: { campaign: Campaign }) {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("all");
  const [status, setStatus] = useState("all");
  const [involvement, setInvolvement] = useState("all");
  const [editor, setEditor] = useState<{ npc: Npc; existing: boolean }>();
  const [deleting, setDeleting] = useState<Npc>();
  const update = useWorkspace((state) => state.update);
  const rows = campaign.npcs.filter(
    (npc) =>
      matches(search, npc.name, npc.role) &&
      (location === "all" ||
        npc.locationId === (location === "none" ? null : location)) &&
      (status === "all" || npc.status === status) &&
      (involvement === "all" || linked(npc) === (involvement === "linked")),
  );
  return (
    <div className="page-stack">
      <ModuleHeading
        title="NPCs"
        label="Registros"
        icon={Contact}
        action="Novo NPC"
        add={() =>
          setEditor({
            npc: npcSchema.parse({
              id: makeId(),
              name: "Novo NPC",
              role: "",
              age: null,
              secret: "",
            }),
            existing: false,
          })
        }
      />
      <div className="filter-bar npc-filters">
        <SearchField label="Buscar NPCs" value={search} change={setSearch} />
        <TextSelect
          label="Filtrar por localização"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
        >
          <option value="all">Todos os locais</option>
          <option value="none">Sem local</option>
          {campaign.locations.map((place) => (
            <option key={place.id} value={place.id}>
              {place.name}
            </option>
          ))}
        </TextSelect>
        <TextSelect
          label="Filtrar por status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="all">Todos os status</option>
          {npcStatuses.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </TextSelect>
        <TextSelect
          label="Participação na investigação"
          value={involvement}
          onChange={(event) => setInvolvement(event.target.value)}
        >
          <option value="all">Todos os NPCs</option>
          <option value="linked">Com pistas ou vínculos</option>
          <option value="unlinked">Sem pistas e vínculos</option>
        </TextSelect>
      </div>
      <div className="sheet-list">
        {rows.map((npc) => (
          <article key={npc.id} className="panel panel-section sheet-card">
            <header className="sheet-header">
              <Portrait
                image={npc.portrait}
                name={npc.name}
                fallback={UserRound}
              />
              <div className="sheet-heading">
                <p className="eyebrow">
                  {[npc.status, npc.role].filter(Boolean).join(" · ")}
                </p>
                <h2>{npc.name}</h2>
              </div>
              <div className="actions">
                <EditButton
                  name={npc.name}
                  onClick={() => setEditor({ npc, existing: true })}
                />
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={"Excluir " + npc.name}
                  title="Excluir"
                  onClick={() => setDeleting(npc)}
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            </header>
            <DataRows
              rows={[
                [
                  "Localização",
                  campaign.locations.find(
                    (place) => place.id === npc.locationId,
                  )?.name,
                ],
                ["Idade", npc.age],
                ["Confiança", npc.trust + "/5"],
                ["Hostilidade", npc.hostility + "/5"],
                ["Informações públicas", npc.publicText],
              ]}
            />
            <Fields title="Informações do mestre">
              <DataRows
                rows={[
                  ...details
                    .slice(1)
                    .map(([key, label]): [string, string] => [label, npc[key]]),
                  [
                    "Sessões",
                    campaign.sessions
                      .filter((item) => npc.sessionIds.includes(item.id))
                      .map((item) => item.title)
                      .join(", "),
                  ],
                  [
                    "Evidências",
                    campaign.evidence
                      .filter((item) => npc.evidenceIds.includes(item.id))
                      .map((item) => item.title)
                      .join(", "),
                  ],
                  [
                    "NPCs relacionados",
                    campaign.npcs
                      .filter((item) => npc.npcIds.includes(item.id))
                      .map((item) => item.name)
                      .join(", "),
                  ],
                ]}
              />
              {npc.combat && (
                <DataRows
                  rows={[
                    ["PV", npc.combat.hp],
                    ["Defesa", npc.combat.defense],
                    ["Iniciativa", npc.combat.initiative],
                    [
                      "Deslocamento",
                      npc.combat.movement === null
                        ? null
                        : npc.combat.movement + " m",
                    ],
                    ...Object.entries(npc.combat.attributes).map(
                      ([key, value]) =>
                        [attributes[key as Attribute], value] as [
                          string,
                          number | null,
                        ],
                    ),
                    ["Ações", npc.combat.actions],
                  ]}
                />
              )}
            </Fields>
          </article>
        ))}
      </div>
      {!rows.length && <NoRecords text="Nenhum NPC encontrado." />}
      {editor && (
        <NpcEditor
          npc={editor.npc}
          existing={editor.existing}
          campaign={campaign}
          close={() => setEditor(undefined)}
          save={(npc) =>
            update(
              campaign.id,
              (current) => ({
                npcs: putById(current.npcs, npc, editor.existing),
              }),
              "NPC salvo.",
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
                ...unlinkNarrativeRecord(current, "npcIds", deleting.id),
                npcs: current.npcs
                  .filter((npc) => npc.id !== deleting.id)
                  .map((npc) => ({
                    ...npc,
                    npcIds: npc.npcIds.filter((id) => id !== deleting.id),
                  })),
              }),
              "NPC excluído.",
            )
          }
        />
      )}
    </div>
  );
}

function NpcEditor({
  npc,
  existing,
  campaign,
  close,
  save,
}: {
  npc: Npc;
  existing: boolean;
  campaign: Campaign;
  close: () => void;
  save: (npc: Npc) => Promise<void>;
}) {
  return (
    <Dialog title={existing ? "Editar " + npc.name : "Novo NPC"} close={close}>
      <EditForm
        submitLabel="Salvar NPC"
        image={{ value: npc.portrait }}
        close={close}
        save={dataToSave}
      >
        <div className="form-grid">
          <TextField
            label="Nome"
            name="name"
            defaultValue={npc.name}
            required
            maxLength={120}
            autoFocus
          />
          <TextField label="Ocupação" name="role" defaultValue={npc.role} />
          <TextField
            label="Idade"
            name="age"
            type="number"
            min={0}
            defaultValue={npc.age ?? undefined}
          />
          <TextSelect label="Status" name="status" defaultValue={npc.status}>
            {npcStatuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </TextSelect>
          <TextSelect
            label="Localização"
            name="location"
            defaultValue={npc.locationId ?? ""}
          >
            <option value="">Sem local</option>
            {campaign.locations.map((place) => (
              <option key={place.id} value={place.id}>
                {place.name}
              </option>
            ))}
          </TextSelect>
          <TextField
            label="Confiança (0–5)"
            name="trust"
            type="number"
            min={0}
            max={5}
            defaultValue={npc.trust}
            required
          />
          <TextField
            label="Hostilidade (0–5)"
            name="hostility"
            type="number"
            min={0}
            max={5}
            defaultValue={npc.hostility}
            required
          />
        </div>
        <Fields title="Descrição, segredos e pistas" open>
          {details.map(([key, label]) => (
            <TextArea
              key={key}
              label={label}
              name={key}
              defaultValue={npc[key]}
            />
          ))}
        </Fields>
        <Fields title="Vínculos" open>
          <LinkOptions
            label="Sessões relacionadas"
            name="sessions"
            available={campaign.sessions.map((item) => ({
              id: item.id,
              name: item.title,
            }))}
            selected={npc.sessionIds}
          />
          <LinkOptions
            label="Evidências relacionadas"
            name="evidence"
            available={campaign.evidence.map((item) => ({
              id: item.id,
              name: item.title,
            }))}
            selected={npc.evidenceIds}
          />
          <LinkOptions
            label="NPCs relacionados"
            name="npcs"
            available={campaign.npcs.filter((item) => item.id !== npc.id)}
            selected={npc.npcIds}
          />
        </Fields>
        <Fields title="Ficha de combate opcional" open={Boolean(npc.combat)}>
          <Check
            label="Usar ficha de combate"
            name="combat"
            defaultChecked={Boolean(npc.combat)}
          />
          <div className="form-grid">
            <TextField
              label="PV"
              name="hp"
              type="number"
              min={0}
              defaultValue={npc.combat?.hp ?? undefined}
            />
            <TextField
              label="Defesa"
              name="defense"
              type="number"
              min={0}
              defaultValue={npc.combat?.defense ?? undefined}
            />
            <TextField
              label="Deslocamento (m)"
              name="movement"
              type="number"
              min={0}
              step="any"
              defaultValue={npc.combat?.movement ?? undefined}
            />
          </div>
          <AttributeFields
            scores={npc.combat?.attributes ?? blankAttributes()}
          />
          <TextField
            label="Iniciativa"
            name="initiative"
            defaultValue={npc.combat?.initiative}
          />
          <TextArea
            label="Ações"
            name="actions"
            defaultValue={npc.combat?.actions}
          />
        </Fields>
      </EditForm>
    </Dialog>
  );

  function dataToSave(data: FormData, portrait: string | null) {
    return save(
      npcSchema.parse({
        ...npc,
        name: field(data, "name"),
        role: field(data, "role"),
        age: numberField(data, "age"),
        portrait,
        locationId: field(data, "location") || null,
        status: field(data, "status"),
        trust: numberField(data, "trust"),
        hostility: numberField(data, "hostility"),
        ...Object.fromEntries(details.map(([key]) => [key, field(data, key)])),
        sessionIds: data.getAll("sessions"),
        evidenceIds: data.getAll("evidence"),
        npcIds: data.getAll("npcs"),
        combat: data.has("combat")
          ? {
              ...npc.combat,
              hp: numberField(data, "hp"),
              defense: numberField(data, "defense"),
              movement: numberField(data, "movement"),
              attributes: readAttributes(data),
              initiative: field(data, "initiative"),
              actions: field(data, "actions"),
            }
          : null,
      }),
    );
  }
}
