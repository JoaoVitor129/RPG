import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { Discovery } from "./Clues";
import { clues, locationById, type Clue } from "./data";
import { interviews, photoCluePoints, photoImage, photos } from "./extras";
import { Surface } from "./Surface";

type Photo = (typeof photos)[number];
export type OpenPhoto = (photo: Pick<Clue, "id" | "title">) => void;

export function PhotoCard({ photo, open }: { photo: Photo; open: OpenPhoto }) {
  const [missing, setMissing] = useState(false);
  return (
    <article className="clue-card">
      <button
        className="clue-open"
        type="button"
        onClick={() => open(photo)}
        aria-label={"Abrir foto de " + photo.title}
      >
        <span className="clue-thumb photo-thumb">
          {missing ? (
            <span className="asset-missing">Imagem indisponível</span>
          ) : (
            <img
              src={photoImage(photo.id)}
              alt=""
              loading="lazy"
              onError={() => setMissing(true)}
            />
          )}
        </span>
        <span className="clue-copy">
          <strong>{photo.title}</strong>
        </span>
      </button>
    </article>
  );
}

export function Photos({ open, found }: { open: OpenPhoto; found: string[] }) {
  const [params, setParams] = useSearchParams();
  const master = params.get("visao") === "mestre";
  const photo =
    photos.find((item) => item.id === params.get("foto")) ?? photos[0];
  const points = (photoCluePoints[photo.id] ?? []).flatMap((point) => {
    const clue = clues.find((item) => item.id === point.clue);
    return clue ? [{ ...point, clue }] : [];
  });
  const localClues = clues.filter((clue) =>
    clue.locations.includes(photo.location),
  );
  return (
    <section className="gallery page-width">
      <header className="page-title">
        <h1>Fotos</h1>
        <div
          className="period-toggle"
          role="group"
          aria-label="Visão das fotos"
        >
          <button
            type="button"
            aria-pressed={!master}
            onClick={() => setParams({})}
          >
            Jogadores
          </button>
          <button
            type="button"
            aria-pressed={master}
            onClick={() => setParams({ visao: "mestre", foto: photo.id })}
          >
            Mestre
          </button>
        </div>
      </header>
      {master ? (
        <div className="map-layout-simple">
          <div className="map-sheet">
            <Surface
              key={photo.id}
              src={photoImage(photo.id)}
              alt={photo.title}
              className="map-surface"
            >
              {points.map(({ clue, x, y }) => (
                <button
                  key={clue.id}
                  type="button"
                  className="map-marker photo-marker"
                  aria-label={"Abrir " + clue.id + " — " + clue.title}
                  data-found={found.includes(clue.id)}
                  style={{ left: x + "%", top: y + "%" }}
                  onClick={() => open(clue)}
                >
                  <span aria-hidden="true">{clue.id}</span>
                  <span className="map-tip" aria-hidden="true">
                    {clue.title}
                  </span>
                </button>
              ))}
            </Surface>
          </div>
          <aside className="location-panel" aria-label="Pistas da foto">
            <label className="photo-select">
              Imagem
              <select
                aria-label="Imagem do mestre"
                value={photo.id}
                onChange={(event) =>
                  setParams({ visao: "mestre", foto: event.target.value })
                }
              >
                {photos.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
            {points.length > 0 && (
              <p className="subtle">
                Toque nos pontos da imagem para abrir a pista. As posições são
                referências para a mesa.
              </p>
            )}
            {!points.length && (
              <p className="subtle">
                Esta imagem não tem ponto de descoberta marcado.
              </p>
            )}
            {localClues.map((clue) => (
              <div className="photo-clue" key={clue.id}>
                <button type="button" onClick={() => open(clue)}>
                  {clue.id} · {clue.title}
                </button>
                <p className="subtle">{clue.where}</p>
              </div>
            ))}
          </aside>
        </div>
      ) : (
        <div className="clue-grid photo-grid">
          {photos.map((photo) => (
            <PhotoCard key={photo.id} photo={photo} open={open} />
          ))}
        </div>
      )}
    </section>
  );
}

export function Interviews({
  place,
  found,
  open,
}: Pick<Discovery, "found" | "open"> & { place?: string }) {
  const entries = interviews.filter((npc) => !place || npc.location === place);
  if (!entries.length) return null;
  return (
    <div className="interviews">
      <p className="subtle">Testes e DTs sugeridos para a mesa.</p>
      {entries.map((npc) => (
        <details key={npc.name}>
          <summary>
            <strong>{npc.name}</strong>
            <span>
              {npc.test} · DT {npc.dt}
            </span>
          </summary>
          <div className="interview-body">
            {!place && (
              <p className="subtle">{locationById(npc.location)?.name}</p>
            )}
            <p>{npc.approach}</p>
            <p>
              <strong>Sucesso</strong> {npc.success}
            </p>
            <p>
              <strong>Falha</strong> {npc.failure}
            </p>
            <ul aria-label="Pistas relacionadas">
              {clues
                .filter((clue) => npc.clues.includes(clue.id))
                .map((clue) => (
                  <li key={clue.id}>
                    <button type="button" onClick={() => open(clue)}>
                      {clue.id} · {clue.title}
                      {found.includes(clue.id) && " ✓"}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        </details>
      ))}
    </div>
  );
}
