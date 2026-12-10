import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CircleDot,
  Map as MapIcon,
  MapPin,
  MonitorUp,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import type { Campaign } from "../../domain/campaign";
import { makeId } from "../../domain/campaign";
import {
  fogged,
  locationSchema,
  locationStates,
  mapKinds,
  mapSchema,
  markerSchema,
  tokenSchema,
  type BattleMap,
  type Location,
  type MapMarker,
  type MapPoint,
  type MapToken,
} from "../../domain/cartography";
import { unlinkNarrativeRecord } from "../../domain/narrativeLinks";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import { publishMap } from "../presentation/channel";
import { putById } from "../sheets/changes";
import {
  CampaignRequired,
  DataRows,
  DeleteDialog,
  EditButton,
  Fields,
  ModuleHeading,
  NoRecords,
  Portrait,
} from "../sheets/shared";
import { MapCanvas, type MapTarget, type Placement } from "./MapCanvas";
import {
  LocationEditor,
  MapEditor,
  MarkerEditor,
  TokenEditor,
} from "./MapEditors";

export function MapsPage() {
  const campaign = useCampaign();
  return campaign ? (
    <CampaignMaps key={campaign.id} campaign={campaign} />
  ) : (
    <div className="page-stack">
      <ModuleHeading title="Mapas" label="Operações" icon={MapIcon} />
      <CampaignRequired />
    </div>
  );
}
function CampaignMaps({ campaign }: { campaign: Campaign }) {
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState<{
    map: BattleMap;
    existing: boolean;
  }>();
  const [deleting, setDeleting] = useState<BattleMap>();
  const { update } = useWorkspace();
  const placeId = params.get("local");
  const map =
    campaign.maps.find((item) => item.id === params.get("map")) ??
    campaign.maps.find((item) =>
      item.markers.some((marker) => placeId && marker.locationId === placeId),
    ) ??
    campaign.maps[0];
  const switchMap = (id: string) => setParams({ map: id });
  return (
    <div className="page-stack">
      <ModuleHeading
        title="Mapas"
        label="Operações"
        icon={MapIcon}
        action="Novo mapa"
        add={() =>
          setEditing({
            existing: false,
            map: mapSchema.parse({ id: makeId(), name: "Novo mapa" }),
          })
        }
      />
      {map ? (
        <>
          <div className="map-selector">
            <nav
              aria-label="Mapas da campanha"
              className="actions narrative-tabs"
            >
              {campaign.maps.map((item) => (
                <Button
                  key={item.id}
                  variant={item.id === map.id ? "primary" : "secondary"}
                  aria-pressed={item.id === map.id}
                  onClick={() => switchMap(item.id)}
                >
                  {item.name}
                </Button>
              ))}
            </nav>
            <div className="actions">
              <EditButton
                name={map.name}
                onClick={() => setEditing({ map, existing: true })}
              />
              <Button
                size="icon"
                title="Excluir mapa"
                aria-label={"Excluir " + map.name}
                variant="ghost"
                onClick={() => setDeleting(map)}
              >
                <Trash2 size={15} />
              </Button>
            </div>
          </div>
          <MapWork
            key={map.id}
            map={map}
            campaign={campaign}
            placeId={placeId}
            switchMap={switchMap}
          />
        </>
      ) : (
        <NoRecords text="Cadastre um mapa para posicionar marcadores e tokens." />
      )}
      {editing && (
        <MapEditor
          map={editing.map}
          existing={editing.existing}
          close={() => setEditing(undefined)}
          save={async (value) => {
            await update(
              campaign.id,
              (current) => {
                const live = current.maps.find((item) => item.id === value.id);
                const next = live
                  ? {
                      ...value,
                      markers: live.markers,
                      tokens: live.tokens,
                      fog: live.fog,
                    }
                  : value;
                return { maps: putById(current.maps, next, editing.existing) };
              },
              "Mapa salvo.",
            );
            switchMap(value.id);
          }}
        />
      )}
      {deleting && (
        <DeleteDialog
          name={deleting.name}
          close={() => setDeleting(undefined)}
          remove={async () => {
            await update(
              campaign.id,
              (current) => ({
                maps: current.maps.filter((item) => item.id !== deleting.id),
                locations: current.locations.map((item) =>
                  item.interiorId === deleting.id
                    ? { ...item, interiorId: null }
                    : item,
                ),
              }),
              "Mapa excluído.",
            );
          }}
        />
      )}
    </div>
  );
}
type Edit =
  | { kind: "marker"; item: MapMarker; existing: boolean }
  | { kind: "token"; item: MapToken; existing: boolean }
  | { kind: "location"; item: Location; existing: boolean };
type Delete = {
  kind: "marker" | "token" | "location";
  id: string;
  title: string;
};

function MapWork({
  map,
  campaign,
  placeId,
  switchMap,
}: {
  map: BattleMap;
  campaign: Campaign;
  placeId: string | null;
  switchMap: (id: string) => void;
}) {
  const [selection, setSelection] = useState<MapTarget>();
  const [placing, setPlacing] = useState<Placement>();
  const [edit, setEdit] = useState<Edit>();
  const [deleting, setDeleting] = useState<Delete>();
  const [projecting, setProjecting] = useState(false);
  const { update, feedback } = useWorkspace();
  const pointed = placeId
    ? map.markers.find((item) => item.locationId === placeId)
    : undefined;
  const selected =
    selection ??
    (pointed ? { kind: "marker" as const, id: pointed.id } : undefined);
  const marker =
    selected?.kind === "marker"
      ? map.markers.find((item) => item.id === selected.id)
      : undefined;
  const token =
    selected?.kind === "token"
      ? map.tokens.find((item) => item.id === selected.id)
      : undefined;
  const location = marker?.locationId
    ? campaign.locations.find((item) => item.id === marker.locationId)
    : undefined;
  async function change(
    transform: (current: BattleMap) => BattleMap,
    message?: string,
  ) {
    await update(
      campaign.id,
      (current) => {
        const live = current.maps.find((item) => item.id === map.id);
        if (!live) throw new Error("O mapa já foi removido.");
        return {
          maps: current.maps.map((item) =>
            item.id === live.id ? transform(live) : item,
          ),
        };
      },
      message,
    );
  }
  function createAt(kind: Placement, point: MapPoint = { x: 50, y: 50 }) {
    setPlacing(undefined);
    if (kind === "marker")
      setEdit({
        kind,
        existing: false,
        item: markerSchema.parse({
          id: makeId(),
          label: "Novo marcador",
          ...point,
        }),
      });
    else
      setEdit({
        kind,
        existing: false,
        item: tokenSchema.parse({
          id: makeId(),
          label: "Novo token",
          ...point,
        }),
      });
  }
  async function project() {
    setProjecting(true);
    try {
      await publishMap(campaign.id, map, campaign.locations);
      feedback("Mapa enviado à apresentação.");
    } catch {
      feedback("Não foi possível exibir o mapa.");
    } finally {
      setProjecting(false);
    }
  }
  return (
    <>
      <div className="map-banner">
        <span className="eyebrow">
          {mapKinds[map.kind]}{" "}
          {map.grid.enabled && " · Grid " + map.grid.size + " px"}
        </span>
        <div className="actions">
          <Button
            variant="primary"
            disabled={projecting}
            onClick={() => void project()}
          >
            <MonitorUp size={16} /> Exibir mapa
          </Button>
        </div>
      </div>
      <div className="map-layout">
        <div className="map-main">
          <MapCanvas
            map={map}
            locations={campaign.locations}
            selection={selected}
            placing={placing}
            select={setSelection}
            place={createAt}
            move={(item, point) =>
              safe(
                change((current) =>
                  item.kind === "marker"
                    ? {
                        ...current,
                        markers: current.markers.map((marker) =>
                          marker.id === item.id
                            ? { ...marker, ...point }
                            : marker,
                        ),
                      }
                    : {
                        ...current,
                        tokens: current.tokens.map((token) =>
                          token.id === item.id ? { ...token, ...point } : token,
                        ),
                      },
                ),
              )
            }
            fogChange={(area) =>
              safe(
                change(
                  (current) => ({
                    ...current,
                    fog: {
                      ...current.fog,
                      areas: [...current.fog.areas, area],
                    },
                  }),
                  area.mode === "hide"
                    ? "Região ocultada."
                    : "Região revelada.",
                ),
              )
            }
            fogControls={
              <div
                className="canvas-toolbar map-fog-bar"
                role="group"
                aria-label="Neblina de guerra"
              >
                <span className="muted">
                  {map.fog.areas.length}{" "}
                  {map.fog.areas.length === 1 ? "região" : "regiões"}
                </span>
                <div className="actions">
                  <Button
                    onClick={() =>
                      safe(
                        change(
                          (current) => ({
                            ...current,
                            fog: { base: "hidden", areas: [] },
                          }),
                          "Mapa coberto.",
                        ),
                      )
                    }
                  >
                    Cobrir mapa
                  </Button>
                  <Button
                    onClick={() =>
                      safe(
                        change(
                          (current) => ({
                            ...current,
                            fog: { base: "clear", areas: [] },
                          }),
                          "Neblina removida.",
                        ),
                      )
                    }
                  >
                    Limpar neblina
                  </Button>
                  <Button
                    disabled={!map.fog.areas.length}
                    onClick={() =>
                      safe(
                        change(
                          (current) => ({
                            ...current,
                            fog: {
                              ...current.fog,
                              areas: current.fog.areas.slice(0, -1),
                            },
                          }),
                          "Região desfeita.",
                        ),
                      )
                    }
                  >
                    <RotateCcw size={15} /> Desfazer região
                  </Button>
                </div>
              </div>
            }
          />
          {map.notes && (
            <Fields title="Anotações do mapa">
              <p className="evidence-text">{map.notes}</p>
            </Fields>
          )}
        </div>
        <aside className="map-main">
          <section className="panel panel-section">
            <header className="section-head">
              <h2>
                <MapPin size={17} /> Marcadores e tokens
              </h2>
            </header>
            <div className="actions">
              <Button onClick={() => createAt("marker")}>
                <Plus size={15} /> Marcador
              </Button>
              <Button onClick={() => createAt("token")}>
                <Plus size={15} /> Token
              </Button>
              <Button
                onClick={() =>
                  setEdit({
                    kind: "location",
                    existing: false,
                    item: locationSchema.parse({
                      id: makeId(),
                      name: "Novo local",
                    }),
                  })
                }
              >
                <Plus size={15} /> Local
              </Button>
            </div>
            <div className="actions map-placement">
              <Button
                variant="ghost"
                aria-pressed={placing === "marker"}
                onClick={() =>
                  setPlacing(placing === "marker" ? undefined : "marker")
                }
              >
                Marcar no mapa
              </Button>
              <Button
                variant="ghost"
                aria-pressed={placing === "token"}
                onClick={() =>
                  setPlacing(placing === "token" ? undefined : "token")
                }
              >
                Colocar token no mapa
              </Button>
            </div>
            <ul className="record-list map-object-list">
              {(
                [
                  ["marker", map.markers],
                  ["token", map.tokens],
                ] as const
              ).flatMap(([kind, items]) =>
                items.map((item) => (
                  <li key={kind + item.id}>
                    <button
                      aria-pressed={
                        selected?.kind === kind && selected.id === item.id
                      }
                      onClick={() => setSelection({ kind, id: item.id })}
                    >
                      {kind === "marker" ? (
                        <MapPin size={15} />
                      ) : (
                        <CircleDot size={15} />
                      )}
                      <span>{item.label}</span>
                    </button>
                  </li>
                )),
              )}
            </ul>
            {!map.markers.length && !map.tokens.length && (
              <p className="muted">Nenhum elemento neste mapa.</p>
            )}
          </section>
          {marker && (
            <section className="panel panel-section">
              <header className="section-head">
                <h2>{marker.label}</h2>
              </header>
              {(marker.hidden || location?.hidden) && (
                <p className="muted">Marcador exclusivo do mestre</p>
              )}
              {fogged(marker, map.fog) && (
                <p className="muted">Coberto pela neblina</p>
              )}
              <DataRows
                rows={[
                  ["Posição", marker.x + "%, " + marker.y + "%"],
                  ["Anotação privada", marker.note],
                ]}
              />
              <div className="actions">
                <EditButton
                  name={marker.label}
                  onClick={() =>
                    setEdit({ kind: "marker", item: marker, existing: true })
                  }
                />
                <Button
                  variant="ghost"
                  onClick={() =>
                    setDeleting({
                      kind: "marker",
                      id: marker.id,
                      title: marker.label,
                    })
                  }
                >
                  Remover marcador
                </Button>
              </div>
              {location && (
                <LocationSummary
                  location={location}
                  campaign={campaign}
                  switchMap={switchMap}
                  edit={() =>
                    setEdit({
                      kind: "location",
                      item: location,
                      existing: true,
                    })
                  }
                  remove={() =>
                    setDeleting({
                      kind: "location",
                      id: location.id,
                      title: location.name,
                    })
                  }
                />
              )}
            </section>
          )}
          {token && (
            <section className="panel panel-section">
              <header className="section-head">
                <h2>{token.label}</h2>
              </header>
              {(token.hidden || fogged(token, map.fog)) && (
                <p className="muted">
                  {token.hidden
                    ? "Token exclusivo do mestre"
                    : "Coberto pela neblina"}
                </p>
              )}
              <DataRows
                rows={[
                  ["Posição", token.x + "%, " + token.y + "%"],
                  ["Ficha", sourceName(campaign, token)],
                  ["Anotação privada", token.note],
                ]}
              />
              <div className="actions">
                <EditButton
                  name={token.label}
                  onClick={() =>
                    setEdit({ kind: "token", item: token, existing: true })
                  }
                />
                <Button
                  variant="ghost"
                  onClick={() =>
                    setDeleting({
                      kind: "token",
                      id: token.id,
                      title: token.label,
                    })
                  }
                >
                  Remover token
                </Button>
              </div>
            </section>
          )}
        </aside>
      </div>
      {edit?.kind === "marker" && (
        <MarkerEditor
          marker={edit.item}
          existing={edit.existing}
          campaign={campaign}
          close={() => setEdit(undefined)}
          save={async (item) => {
            await change(
              (current) => ({
                ...current,
                markers: putById(current.markers, item, edit.existing),
              }),
              "Marcador salvo.",
            );
            setSelection({ kind: "marker", id: item.id });
          }}
        />
      )}
      {edit?.kind === "token" && (
        <TokenEditor
          token={edit.item}
          existing={edit.existing}
          campaign={campaign}
          close={() => setEdit(undefined)}
          save={async (item) => {
            await change(
              (current) => ({
                ...current,
                tokens: putById(current.tokens, item, edit.existing),
              }),
              "Token salvo.",
            );
            setSelection({ kind: "token", id: item.id });
          }}
        />
      )}
      {edit?.kind === "location" && (
        <LocationEditor
          location={edit.item}
          existing={edit.existing}
          campaign={campaign}
          close={() => setEdit(undefined)}
          save={async (item) => {
            const pin = edit.existing
              ? undefined
              : markerSchema.parse({
                  id: makeId(),
                  label: item.name,
                  x: 50,
                  y: 50,
                  locationId: item.id,
                });
            await update(
              campaign.id,
              (current) => ({
                locations: putById(current.locations, item, edit.existing),
                maps: pin
                  ? current.maps.map((board) =>
                      board.id === map.id
                        ? { ...board, markers: [...board.markers, pin] }
                        : board,
                    )
                  : current.maps,
              }),
              "Local salvo.",
            );
            if (pin) setSelection({ kind: "marker", id: pin.id });
          }}
        />
      )}
      {deleting && (
        <DeleteDialog
          name={deleting.title}
          close={() => setDeleting(undefined)}
          remove={async () => {
            if (deleting.kind === "location") {
              const id = deleting.id;
              await update(
                campaign.id,
                (current) => ({
                  ...unlinkNarrativeRecord(current, "locationIds", id),
                  locations: current.locations.filter((item) => item.id !== id),
                  maps: current.maps.map((item) => ({
                    ...item,
                    markers: item.markers.filter(
                      (marker) => marker.locationId !== id,
                    ),
                  })),
                  evidence: current.evidence.map((item) =>
                    item.locationId === id
                      ? { ...item, locationId: null }
                      : item,
                  ),
                  npcs: current.npcs.map((item) =>
                    item.locationId === id
                      ? { ...item, locationId: null }
                      : item,
                  ),
                }),
                "Local excluído.",
              );
            } else
              await change(
                (current) =>
                  deleting.kind === "marker"
                    ? {
                        ...current,
                        markers: current.markers.filter(
                          (item) => item.id !== deleting.id,
                        ),
                      }
                    : {
                        ...current,
                        tokens: current.tokens.filter(
                          (item) => item.id !== deleting.id,
                        ),
                      },
                "Elemento excluído.",
              );
            setSelection(undefined);
          }}
        />
      )}
    </>
  );
}

function sourceName(campaign: Campaign, token: MapToken) {
  const source = token.source;
  const records =
    source?.kind === "agent"
      ? campaign.agents
      : source?.kind === "npc"
        ? campaign.npcs
        : campaign.creatures;
  return source
    ? (records.find((item) => item.id === source.id)?.name ?? "Ficha removida")
    : "";
}

function LocationSummary({
  location,
  campaign,
  edit,
  remove,
  switchMap,
}: {
  location: Location;
  campaign: Campaign;
  edit: () => void;
  remove: () => void;
  switchMap: (id: string) => void;
}) {
  const next = campaign.maps.find((item) => item.id === location.interiorId);
  const evidence = campaign.evidence.filter(
    (item) =>
      item.locationId === location.id || location.evidenceIds.includes(item.id),
  );
  return (
    <Fields title="Local vinculado" open>
      <div className="sheet-header">
        <Portrait
          name={location.name}
          image={location.image}
          fallback={MapPin}
        />
        <div className="sheet-heading">
          <h3>{location.name}</h3>
        </div>
      </div>
      <DataRows
        rows={[
          ["Exploração", locationStates[location.status]],
          ["Descrição pública", location.publicText],
          ["Descrição do mestre", location.secret],
          [
            "NPCs",
            campaign.npcs
              .filter(
                (item) =>
                  location.npcIds.includes(item.id) ||
                  item.locationId === location.id,
              )
              .map((item) => item.name)
              .join(", "),
          ],
          [
            "Acontecimentos",
            campaign.timeline
              .filter((item) => location.timelineIds.includes(item.id))
              .map((item) => item.title)
              .join(", "),
          ],
        ]}
      />
      {evidence.length > 0 && (
        <ul className="record-list">
          {evidence.map((item) => (
            <li key={item.id}>
              <Link
                className="record-note-link"
                to={"/evidencias?evidence=" + encodeURIComponent(item.id)}
              >
                {item.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="actions">
        <Button onClick={edit}>Editar local</Button>
        {next && (
          <Button onClick={() => switchMap(next.id)}>Abrir mapa interno</Button>
        )}
        <Button variant="ghost" onClick={remove}>
          Excluir local
        </Button>
      </div>
    </Fields>
  );
}
