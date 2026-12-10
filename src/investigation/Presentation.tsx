import { useEffect, useState } from "react";
import { clueImage, clues, mapImage, mapTitle } from "./data";
import { photoImage, photos } from "./extras";

const channelName = "ultima-colheita.apresentacao";
const windowName = "ultima-colheita-jogadores";
let playerWindow: Window | null = null;

export function visualImage(id: string) {
  if (id === "dia" || id === "noite") return mapImage(id);
  return photos.some((photo) => photo.id === id)
    ? photoImage(id)
    : clueImage(id);
}

function validImage(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (value === "dia" ||
      value === "noite" ||
      clues.some((clue) => clue.id === value) ||
      photos.some((photo) => photo.id === value))
  );
}

export function present(value: string | null) {
  if (value !== null && !validImage(value)) return false;
  if (!playerWindow || playerWindow.closed) {
    if (value === null) {
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel(channelName);
        channel.postMessage(null);
        channel.close();
      }
      return true;
    }
    playerWindow = window.open(
      new URL("#/apresentacao?imagem=" + value, window.location.href),
      windowName,
      "popup,width=1100,height=760",
    );
    return Boolean(playerWindow);
  }
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel(channelName);
    channel.postMessage(value);
    channel.close();
  }
  // Keep a reload on the last explicit slide, also covering the popup's startup.
  const url = "#/apresentacao" + (value ? "?imagem=" + value : "");
  try {
    playerWindow.location.replace(url);
  } catch {
    playerWindow = null;
    return false;
  }
  return true;
}

function initialSlide() {
  const image = new URLSearchParams(window.location.hash.split("?")[1]).get(
    "imagem",
  );
  return validImage(image) ? image : null;
}

export function Presentation() {
  const [image, setImage] = useState(initialSlide);
  useEffect(() => {
    function onHash() {
      setImage(initialSlide());
    }
    window.addEventListener("hashchange", onHash);
    const channel =
      typeof BroadcastChannel === "undefined"
        ? null
        : new BroadcastChannel(channelName);
    if (channel)
      channel.onmessage = ({ data }) => {
        setImage(validImage(data) ? data : null);
        const fragment = validImage(data) ? "?imagem=" + data : "";
        window.history.replaceState(null, "", "#/apresentacao" + fragment);
      };
    return () => {
      window.removeEventListener("hashchange", onHash);
      channel?.close();
    };
  }, []);
  const isMap = image === "dia" || image === "noite";
  const title = isMap
    ? mapTitle(image)
    : (photos.find((photo) => photo.id === image)?.title ??
      "Evidência " + image);
  return (
    <main className="player-screen" aria-label="Apresentação">
      {image && <img key={image} src={visualImage(image)} alt={title} />}
    </main>
  );
}
