import { useSyncExternalStore } from "react";
import { channelName, readSlide } from "./channel";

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
      {slide.kind === "evidence" && (
        <article>
          <p className="eyebrow">Evidência</p>
          <h1>{slide.title}</h1>
          <p>{slide.body}</p>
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
    </main>
  );
}
