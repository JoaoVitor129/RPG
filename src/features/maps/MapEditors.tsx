import { Dialog } from "../../components/ui/dialog";
import {
  Check,
  EditForm,
  field,
  LinkOptions,
  numberField,
  TextArea,
  TextField,
  TextSelect,
} from "../../components/shared/forms";
import type { Campaign } from "../../domain/campaign";
import {
  locationSchema,
  locationStates,
  mapKinds,
  mapSchema,
  markerSchema,
  tokenSchema,
  type BattleMap,
  type Location,
  type MapMarker,
  type MapToken,
} from "../../domain/cartography";
import { Fields } from "../sheets/shared";

async function dimensions(image: string | null, current: BattleMap) {
  if (!image || image === current.image)
    return { width: current.width, height: current.height };
  const media = new Image();
  media.src = image;
  await media.decode();
  const ratio = media.naturalWidth / media.naturalHeight;
  return ratio >= 1
    ? { width: 1200, height: Math.max(300, Math.round(1200 / ratio)) }
    : { width: Math.max(300, Math.round(1200 * ratio)), height: 1200 };
}
export function MapEditor({
  map,
  existing,
  close,
  save,
}: {
  map: BattleMap;
  existing: boolean;
  close: () => void;
  save: (item: BattleMap) => Promise<void>;
}) {
  return (
    <Dialog title={existing ? "Editar mapa" : "Novo mapa"} close={close}>
      <EditForm
        image={{ value: map.image }}
        close={close}
        submitLabel="Salvar mapa"
        save={async (data, image) =>
          save(
            mapSchema.parse({
              ...map,
              ...(await dimensions(image, map)),
              image,
              name: field(data, "name"),
              kind: field(data, "kind"),
              notes: field(data, "notes"),
              grid: {
                enabled: data.has("grid"),
                size: numberField(data, "size"),
                unit: numberField(data, "unit"),
                label: field(data, "label"),
              },
            }),
          )
        }
      >
        <div className="form-grid">
          <TextField
            name="name"
            label="Nome do mapa"
            required
            maxLength={120}
            defaultValue={map.name}
            autoFocus
          />
          <TextSelect name="kind" label="Tipo de mapa" defaultValue={map.kind}>
            {Object.entries(mapKinds).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </TextSelect>
        </div>
        <Fields title="Grid e escala" open>
          <Check
            name="grid"
            label="Mostrar grid quadrado"
            defaultChecked={map.grid.enabled}
          />
          <div className="form-grid">
            <TextField
              name="size"
              label="Tamanho da célula (px)"
              type="number"
              min={12}
              max={250}
              required
              defaultValue={map.grid.size}
            />
            <TextField
              name="unit"
              label="Distância por célula"
              type="number"
              min={0.01}
              max={1000}
              step="any"
              required
              defaultValue={map.grid.unit}
            />
            <TextField
              name="label"
              label="Unidade de distância"
              maxLength={12}
              required
              defaultValue={map.grid.label}
            />
          </div>
        </Fields>
        <TextArea
          name="notes"
          label="Anotações do mapa"
          defaultValue={map.notes}
        />
      </EditForm>
    </Dialog>
  );
}

export function MarkerEditor({
  marker,
  existing,
  campaign,
  close,
  save,
}: {
  marker: MapMarker;
  existing: boolean;
  campaign: Campaign;
  close: () => void;
  save: (item: MapMarker) => Promise<void>;
}) {
  return (
    <Dialog
      title={existing ? "Editar marcador" : "Novo marcador"}
      close={close}
    >
      <EditForm
        close={close}
        submitLabel="Salvar marcador"
        save={(data) =>
          save(
            markerSchema.parse({
              ...marker,
              label: field(data, "label"),
              x: numberField(data, "x"),
              y: numberField(data, "y"),
              color: field(data, "color"),
              locationId: field(data, "location") || null,
              note: field(data, "note"),
              hidden: data.has("hidden"),
            }),
          )
        }
      >
        <TextField
          label="Nome do marcador"
          name="label"
          required
          maxLength={120}
          defaultValue={marker.label}
          autoFocus
        />
        <TextSelect
          label="Local vinculado"
          name="location"
          defaultValue={marker.locationId ?? ""}
        >
          <option value="">Sem local</option>
          {campaign.locations.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </TextSelect>
        <PointFields x={marker.x} y={marker.y} color={marker.color} />
        <Check
          name="hidden"
          label="Marcador exclusivo do mestre"
          defaultChecked={marker.hidden}
        />
        <TextArea
          name="note"
          label="Anotação privada do marcador"
          defaultValue={marker.note}
        />
      </EditForm>
    </Dialog>
  );
}

export function TokenEditor({
  token,
  existing,
  campaign,
  close,
  save,
}: {
  token: MapToken;
  existing: boolean;
  campaign: Campaign;
  close: () => void;
  save: (item: MapToken) => Promise<void>;
}) {
  const choices = [
    ...campaign.agents.map((item) => ({
      kind: "agent" as const,
      heading: "Agente",
      ...item,
    })),
    ...campaign.npcs.map((item) => ({
      kind: "npc" as const,
      heading: "NPC",
      ...item,
    })),
    ...campaign.creatures.map((item) => ({
      kind: "creature" as const,
      heading: "Criatura",
      ...item,
    })),
  ];
  return (
    <Dialog title={existing ? "Editar token" : "Novo token"} close={close}>
      <EditForm
        close={close}
        submitLabel="Salvar token"
        save={(data) => {
          const linked = choices.find(
            (item) => item.kind + ":" + item.id === field(data, "source"),
          );
          return save(
            tokenSchema.parse({
              ...token,
              label: field(data, "label") || linked?.name || "Token",
              x: numberField(data, "x"),
              y: numberField(data, "y"),
              color: field(data, "color"),
              source: linked ? { kind: linked.kind, id: linked.id } : null,
              note: field(data, "note"),
              hidden: data.has("hidden"),
            }),
          );
        }}
      >
        <TextField
          label="Nome do token"
          name="label"
          maxLength={120}
          defaultValue={token.label === "Novo token" ? "" : token.label}
          placeholder="Nome da ficha vinculada"
          autoFocus
        />
        <TextSelect
          label="Personagem vinculado"
          name="source"
          defaultValue={
            token.source ? token.source.kind + ":" + token.source.id : ""
          }
        >
          <option value="">Sem ficha vinculada</option>
          {choices.map((item) => (
            <option key={item.kind + item.id} value={item.kind + ":" + item.id}>
              {item.heading} · {item.name}
            </option>
          ))}
        </TextSelect>
        <PointFields x={token.x} y={token.y} color={token.color} />
        <Check
          name="hidden"
          label="Token exclusivo do mestre"
          defaultChecked={token.hidden}
        />
        <TextArea
          name="note"
          label="Anotação privada do token"
          defaultValue={token.note}
        />
      </EditForm>
    </Dialog>
  );
}
function PointFields({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <div className="form-grid">
      <TextField
        label="Posição X (%)"
        name="x"
        type="number"
        step=".01"
        min={0}
        max={100}
        required
        defaultValue={x}
      />
      <TextField
        label="Posição Y (%)"
        name="y"
        type="number"
        step=".01"
        min={0}
        max={100}
        required
        defaultValue={y}
      />
      <TextField label="Cor" name="color" type="color" defaultValue={color} />
    </div>
  );
}

export function LocationEditor({
  location,
  existing,
  campaign,
  close,
  save,
}: {
  location: Location;
  existing: boolean;
  campaign: Campaign;
  close: () => void;
  save: (item: Location) => Promise<void>;
}) {
  return (
    <Dialog title={existing ? "Editar local" : "Novo local"} close={close}>
      <EditForm
        image={{ value: location.image }}
        close={close}
        submitLabel="Salvar local"
        save={(data, image) =>
          save(
            locationSchema.parse({
              ...location,
              image,
              name: field(data, "name"),
              publicText: field(data, "publicText"),
              secret: field(data, "secret"),
              hidden: data.has("hidden"),
              status: field(data, "status"),
              interiorId: field(data, "interior") || null,
              npcIds: data.getAll("npcs"),
              evidenceIds: data.getAll("evidence"),
              timelineIds: data.getAll("events"),
            }),
          )
        }
      >
        <div className="form-grid">
          <TextField
            label="Nome do local"
            name="name"
            required
            maxLength={120}
            defaultValue={location.name}
            autoFocus
          />
          <TextSelect
            label="Estado de exploração"
            name="status"
            defaultValue={location.status}
          >
            {Object.entries(locationStates).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </TextSelect>
        </div>
        <TextArea
          label="Descrição pública"
          name="publicText"
          defaultValue={location.publicText}
        />
        <TextArea
          label="Descrição secreta"
          name="secret"
          defaultValue={location.secret}
        />
        <Check
          name="hidden"
          label="Local exclusivo do mestre"
          defaultChecked={location.hidden}
        />
        <TextSelect
          label="Mapa interno"
          name="interior"
          defaultValue={location.interiorId ?? ""}
        >
          <option value="">Sem mapa interno</option>
          {campaign.maps.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </TextSelect>
        <Fields title="Vínculos do local">
          <LinkOptions
            label="NPCs"
            name="npcs"
            available={campaign.npcs}
            selected={location.npcIds}
          />
          <LinkOptions
            label="Pistas e evidências"
            name="evidence"
            available={campaign.evidence.map((item) => ({
              id: item.id,
              name: item.title,
            }))}
            selected={location.evidenceIds}
          />
          <LinkOptions
            label="Acontecimentos"
            name="events"
            available={campaign.timeline.map((item) => ({
              id: item.id,
              name: item.title,
            }))}
            selected={location.timelineIds}
          />
        </Fields>
      </EditForm>
    </Dialog>
  );
}
