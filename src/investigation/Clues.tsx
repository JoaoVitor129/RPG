import { useEffect, useRef, useState } from "react";
import { Check, Maximize, MonitorUp, Search, X } from "lucide-react";
import { clueImage, clues, locationNames, places, type Clue } from "./data";
import { present, visualImage } from "./Presentation";
import { Surface } from "./Surface";
import { Interviews } from "./Supplement";
import type { ClueTest } from "./clueTests";
import { TestHint } from "./TestHint";

export type ClueVisual = Pick<Clue, "id" | "title"> & { test?: ClueTest };

export type Discovery = {
  found: string[];
  toggle: (id: string) => void;
  open: (clue: Clue) => void;
};

function Thumbnail({ clue }: { clue: Clue }) {
  const [missing, setMissing] = useState(false);
  return missing ? (
    <span className="asset-missing">Imagem indisponível</span>
  ) : (
    <img
      src={clueImage(clue.id)}
      alt=""
      loading="lazy"
      onError={() => setMissing(true)}
    />
  );
}
export function ClueCard({
  clue,
  found,
  toggle,
  open,
  compact = false,
}: Discovery & { clue: Clue; compact?: boolean }) {
  const discovered = found.includes(clue.id);
  return (
    <article className={"clue-card " + (compact ? "compact-clue" : "")}>
      <button
        className="clue-open"
        type="button"
        onClick={() => open(clue)}
        aria-label={"Abrir " + clue.id + " — " + clue.title}
      >
        <span className="clue-thumb">
          <Thumbnail clue={clue} />
        </span>
        <span className="clue-copy">
          <span className="case-id">
            {clue.id} · {clue.category}
          </span>
          <strong>{clue.title}</strong>
          <span className="subtle">
            {compact ? clue.where : locationNames(clue)}
          </span>
        </span>
      </button>
      {!compact && (
        <details className="clue-details">
          <summary>Onde encontrar</summary>
          <p>{clue.where}</p>
        </details>
      )}
      <button
        className="discovery-toggle"
        type="button"
        aria-pressed={discovered}
        onClick={() => toggle(clue.id)}
        aria-label={
          (discovered ? "Desmarcar " : "Marcar descoberta ") + clue.id
        }
      >
        <Check size={16} /> {discovered ? "Descoberta" : "Não descoberta"}
      </button>
    </article>
  );
}

const normalized = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
const categories = [...new Set(clues.map((clue) => clue.category))].sort();
export function Gallery(props: Discovery & { emptyProgress: () => void }) {
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const visible = clues.filter(
    (clue) =>
      normalized(clue.id + " " + clue.title).includes(
        normalized(query.trim()),
      ) &&
      (!place || clue.locations.includes(place)) &&
      (!category || clue.category === category) &&
      (!status || props.found.includes(clue.id) === (status === "found")),
  );
  return (
    <section className="gallery page-width">
      <header className="page-title">
        <div>
          <h1>Pistas</h1>
          <p>
            {props.found.length} de {clues.length} pistas descobertas
          </p>
        </div>
        <button
          type="button"
          className="quiet"
          disabled={!props.found.length}
          onClick={() => {
            if (window.confirm("Redefinir todas as pistas descobertas?"))
              props.emptyProgress();
          }}
        >
          Redefinir descobertas
        </button>
      </header>
      <details className="interview-catalog">
        <summary>Consultar NPCs e testes</summary>
        <Interviews {...props} />
      </details>
      <div className="clue-filters" aria-label="Filtros das pistas">
        <label className="search-field">
          <span>Buscar</span>
          <span className="search-input">
            <Search size={18} />
            <input
              type="search"
              placeholder="Nome ou código da pista"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </span>
        </label>
        <label>
          Local
          <select
            aria-label="Local"
            value={place}
            onChange={(event) => setPlace(event.target.value)}
          >
            <option value="">Todos os locais</option>
            {places
              .filter((item) =>
                clues.some((clue) => clue.locations.includes(item.id)),
              )
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          Categoria
          <select
            aria-label="Categoria"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">Todas</option>
            {categories.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          Descoberta
          <select
            aria-label="Descoberta"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">Todas</option>
            <option value="found">Descobertas</option>
            <option value="unfound">Não descobertas</option>
          </select>
        </label>
        <button
          type="button"
          className="quiet"
          disabled={!query && !place && !category && !status}
          onClick={() => {
            setQuery("");
            setPlace("");
            setCategory("");
            setStatus("");
          }}
        >
          Limpar filtros
        </button>
      </div>
      {visible.length === 0 && (
        <p className="empty-state" role="status">
          Nenhuma pista corresponde aos filtros.
        </p>
      )}
      <div className="clue-grid">
        {visible.map((clue) => (
          <ClueCard key={clue.id} clue={clue} {...props} />
        ))}
      </div>
    </section>
  );
}

export function ClueViewer({
  clue,
  close,
  discovery,
}: {
  clue: ClueVisual;
  close: () => void;
  discovery?: { found: boolean; toggle: () => void };
}) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  const photo = clue.id.startsWith("foto-");
  const fullscreenLabel = photo ? "Tela cheia da foto" : "Tela cheia da pista";
  const closeLabel = photo ? "Fechar foto" : "Fechar pista";
  useEffect(() => {
    const dialog = dialogue.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={dialogue}
      className="clue-viewer"
      aria-label={"Visualizador " + (photo ? clue.title : clue.id)}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="viewer-layout">
        <header className="viewer-toolbar">
          <span className="case-id">{photo ? "Foto" : clue.id}</span>
          <button
            type="button"
            className="primary"
            onClick={() =>
              setMessage(
                present(clue.id)
                  ? "Imagem enviada à apresentação."
                  : "Autorize pop-ups no navegador para abrir a apresentação.",
              )
            }
          >
            <MonitorUp size={17} /> Apresentar aos jogadores
          </button>
          <button
            type="button"
            className="icon-action"
            aria-label={fullscreenLabel}
            title={fullscreenLabel}
            onClick={() => {
              if (document.fullscreenElement)
                void document.exitFullscreen().catch(() => {});
              else if (dialogue.current?.requestFullscreen)
                void dialogue.current
                  .requestFullscreen()
                  .catch(() =>
                    setMessage(
                      "O navegador manteve o visualizador em tela expandida.",
                    ),
                  );
            }}
          >
            <Maximize size={18} />
          </button>
          <button
            type="button"
            className="icon-action"
            aria-label={closeLabel}
            title={closeLabel}
            onClick={close}
          >
            <X size={21} />
          </button>
        </header>
        {(clue.test || discovery) && (
          <div className="viewer-notes">
            {clue.test && <TestHint test={clue.test} />}
            {discovery && (
              <button
                type="button"
                className="viewer-discovery"
                aria-pressed={discovery.found}
                onClick={discovery.toggle}
              >
                <Check size={17} />{" "}
                {discovery.found
                  ? "Descoberta · Desmarcar"
                  : "Marcar como descoberta"}
              </button>
            )}
          </div>
        )}
        {message && (
          <p className="viewer-status" role="status">
            {message}
          </p>
        )}
        <Surface src={visualImage(clue.id)} alt={clue.title} />
      </div>
    </dialog>
  );
}
