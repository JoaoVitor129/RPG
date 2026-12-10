import { useSyncExternalStore } from "react";
import { channelName, readSlide } from "./channel";
import { PublicEvidenceMedia } from "../evidence/media";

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
