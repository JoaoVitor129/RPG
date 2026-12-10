import { useState } from "react";
import type { Discovery } from "./Clues";
import { clues, locationById, type Clue } from "./data";
import { interviews, photoImage, photos } from "./extras";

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

export function Photos({ open }: { open: OpenPhoto }) {
  return (
    <section className="gallery page-width">
      <header className="page-title">
        <h1>Fotos</h1>
      </header>
      <div className="clue-grid photo-grid">
        {photos.map((photo) => (
          <PhotoCard key={photo.id} photo={photo} open={open} />
        ))}
      </div>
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
