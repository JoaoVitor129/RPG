import harvestCover from "../../assets/locations/harvest.webp";
import type { Campaign } from "../../domain/campaign";

export function coverUrl(cover: Campaign["cover"]) {
  return cover === "harvest" ? harvestCover : cover;
}

export async function readCover(file: Blob): Promise<string> {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 5_000_000
  ) {
    throw new Error("Selecione uma imagem PNG, JPEG ou WebP de até 5 MB.");
  }
  await createImageBitmap(file).then((bitmap) => bitmap.close());
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result)), {
      once: true,
    });
    reader.addEventListener(
      "error",
      () => reject(new Error("A imagem não pôde ser lida.")),
      { once: true },
    );
    reader.readAsDataURL(file);
  });
}

export async function portableCover(cover: Campaign["cover"]) {
  if (cover !== "harvest") return cover;
  const response = await fetch(harvestCover);
  if (!response.ok) throw new Error("A capa da campanha não está disponível.");
  return readCover(await response.blob());
}
