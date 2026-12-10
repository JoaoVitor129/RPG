import { lazy, Suspense, useSyncExternalStore } from "react";
import { channelName, readSlide } from "./channel";
import { PublicEvidenceMedia } from "../evidence/media";
const PublicBoardView = lazy(() =>
  import("../investigation/BoardCanvas").then((module) => ({
    default: module.PublicBoardView,
  })),
);

function subscribe(sync: () => void) {
  window.addEventListener("storage", sync);
  const channel =
    typeof BroadcastChannel === "undefined"
      ? null
      : new BroadcastChannel(channelName);
  channel?.addEventListener("message", sync);
  return () => {
    window.removeEventListener("storage", sync);
    channel?.close();
  };
}
function getSnapshot() {
  return localStorage.getItem(channelName) ?? "";
}

export default function Presentation() {
  const slide = readSlide(useSyncExternalStore(subscribe, getSnapshot));
  return (
    <main className="presentation">
      {slide.kind === "portrait" && (
        <article>
          <h1>{slide.title}</h1>
          {slide.body && <p className="evidence-text">{slide.body}</p>}
          <PublicEvidenceMedia
            key={slide.mediaId}
            mediaId={slide.mediaId}
            title={slide.title}
          />
        </article>
      )}
      {slide.kind === "map" && (
        <article className="projected-map">
          <h1>{slide.title}</h1>
          <PublicEvidenceMedia
            key={slide.mediaId}
            mediaId={slide.mediaId}
            title={slide.title}
          />
          {slide.locations.length > 0 && (
            <ul
              className="record-list public-map-locations"
              aria-label="Locais revelados"
            >
              {slide.locations.map((place, index) => (
                <li key={index}>
                  <strong>{place.label}</strong>
                  {place.description && <p>{place.description}</p>}
                </li>
              ))}
            </ul>
          )}
        </article>
      )}
      {slide.kind === "board" && (
        <article className="projected-board">
          <h1>Quadro de investigação</h1>
          <Suspense fallback={<p role="status">Carregando quadro…</p>}>
            <PublicBoardView board={slide.board} />
          </Suspense>
        </article>
      )}
      {slide.kind === "narration" && (
        <article>
          <h1>{slide.title}</h1>
          <p className="evidence-text">{slide.body}</p>
        </article>
      )}
      {slide.kind === "meter" && (
        <article>
          <h1>{slide.title}</h1>
          <strong className="projected-total" style={{ color: slide.color }}>
            {slide.value} / {slide.max}
          </strong>
          {slide.stage && <p>{slide.stage}</p>}
        </article>
      )}
      {slide.kind === "evidence" && (
        <article>
          <p className="eyebrow">Evidência</p>
          <h1>{slide.title}</h1>
          <p>{slide.body}</p>
          {slide.mediaId && (
            <PublicEvidenceMedia
              key={slide.mediaId}
              mediaId={slide.mediaId}
              title={slide.title}
            />
          )}
        </article>
      )}
      {slide.kind === "roll" && (
        <article>
          <p className="eyebrow">Rolagem</p>
          <h1>{slide.title}</h1>
          <strong className="projected-total">{slide.total}</strong>
          <p>{slide.body}</p>
        </article>
      )}
      {slide.kind === "initiative" && (
        <article className="projected-initiative">
          <p className="eyebrow">
            {slide.round ? "Rodada " + slide.round : "Ordem de iniciativa"}
          </p>
          <h1>{slide.title}</h1>
          <ol>
            {slide.participants.map((actor, index) => (
              <li key={index} aria-current={actor.active ? "step" : undefined}>
                <span>{actor.name}</span>
                <strong>{actor.value ?? "—"}</strong>
              </li>
            ))}
          </ol>
        </article>
      )}
    </main>
  );
}
