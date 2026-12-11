import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { ClueVisual, Discovery } from "./Clues";
import { clues, locationById } from "./data";
import { discoveryTest } from "./clueTests";
import { TestHint } from "./TestHint";
import { interviews, photoCluePoints, photoImage, photos } from "./extras";
import { Surface } from "./Surface";
import { findings, type Finding } from "./findings";
import { mapFindings, type MapFinding } from "./mapFindings";
import { usePreference } from "./preferences";

type Photo = (typeof photos)[number];
export type OpenPhoto = (photo: ClueVisual) => void;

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

export function useFoundExtras() {
  const [foundExtras, setFoundExtras] = usePreference<string[]>(
    "achados",
    [],
    (value) =>
      Array.isArray(value)
        ? [...findings, ...mapFindings]
            .filter((item) => value.includes(item.id))
            .map((item) => item.id)
        : [],
  );
  return {
    foundExtras,
    toggleFinding: (id: string) =>
      setFoundExtras((current) =>
        current.includes(id)
          ? current.filter((item) => item !== id)
          : [...current, id],
      ),
  };
}

export function Photos({ open, found }: { open: OpenPhoto; found: string[] }) {
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
  const { foundExtras, toggleFinding } = useFoundExtras();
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
  const localFindings = findings.filter((item) => item.photo === photo.id);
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
                  onClick={() =>
                    open({ ...clue, test: discoveryTest(clue.id) })
                  }
                >
                  <span aria-hidden="true">
                    {clue.id}
                    {found.includes(clue.id) && " ✓"}
                  </span>
                  <span className="map-tip" aria-hidden="true">
                    {clue.title}
                  </span>
                </button>
              ))}
              {localFindings.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="map-marker finding-marker"
                  data-kind={item.kind}
                  data-found={foundExtras.includes(item.id)}
                  aria-label={"Abrir achado — " + item.title}
                  style={{ left: item.x + "%", top: item.y + "%" }}
                  onClick={() => setSelectedFinding(item)}
                >
                  <span aria-hidden="true">
                    {foundExtras.includes(item.id)
                      ? "✓"
                      : item.kind === "pista"
                        ? "?"
                        : "+"}
                  </span>
                  <span className="map-tip" aria-hidden="true">
                    {item.title}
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
            {(points.length > 0 || localFindings.length > 0) && (
              <p className="subtle">
                Toque nos pontos. Verde com ✓ indica uma descoberta.
              </p>
            )}
            {!points.length && !localFindings.length && (
              <p className="subtle">
                Esta imagem não tem ponto de descoberta marcado.
              </p>
            )}
            {localClues.map((clue) => (
              <div className="photo-clue" key={clue.id}>
                <button
                  type="button"
                  onClick={() =>
                    open({ ...clue, test: discoveryTest(clue.id) })
                  }
                >
                  {clue.id} · {clue.title}
                </button>
                <p className="subtle">{clue.where}</p>
              </div>
            ))}
            {localFindings.length > 0 && (
              <details className="interview-catalog">
                <summary>Achados opcionais</summary>
                <ul>
                  {localFindings.map((item) => (
                    <li className="photo-clue" key={item.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedFinding(item)}
                      >
                        {item.title}
                        {foundExtras.includes(item.id) && " ✓"}
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </aside>
        </div>
      ) : (
        <div className="clue-grid photo-grid">
          {photos.map((photo) => (
            <PhotoCard key={photo.id} photo={photo} open={open} />
          ))}
        </div>
      )}
      {selectedFinding && (
        <FindingDialog
          item={selectedFinding}
          found={foundExtras.includes(selectedFinding.id)}
          close={() => setSelectedFinding(null)}
          toggle={() => toggleFinding(selectedFinding.id)}
        />
      )}
    </section>
  );
}

export function FindingDialog({
  item,
  found,
  close,
  toggle,
}: {
  item: Finding | MapFinding;
  found: boolean;
  close: () => void;
  toggle: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const test = discoveryTest(item.id);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="finding-dialog"
      aria-label={item.title}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <p className="case-id">
        {item.kind === "pista" ? "Pista opcional" : "Item opcional"}
      </p>
      <h2>{item.title}</h2>
      <p className="subtle">{item.where}</p>
      <p>{item.description}</p>
      {test && <TestHint test={test} />}
      <div className="finding-actions">
        <button
          type="button"
          className="primary"
          aria-pressed={found}
          onClick={toggle}
        >
          {found ? "Encontrado · Desmarcar" : "Marcar como encontrado"}
        </button>
        <button type="button" className="quiet" onClick={close}>
          Fechar
        </button>
      </div>
    </dialog>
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
