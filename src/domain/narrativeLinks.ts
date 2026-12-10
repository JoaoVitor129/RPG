import type { Campaign } from "./campaign";
import type { NoteLinks } from "./narrative";

export function unlinkNarrativeRecord(
  campaign: Campaign,
  key: keyof NoteLinks,
  id: string,
): Pick<Campaign, "notes" | "sessions"> {
  const notes = campaign.notes.map((note) =>
    note.links[key].includes(id)
      ? {
          ...note,
          links: {
            ...note.links,
            [key]: note.links[key].filter((item) => item !== id),
          },
        }
      : note,
  );
  if (key !== "npcIds" && key !== "evidenceIds" && key !== "locationIds")
    return { notes, sessions: campaign.sessions };
  const sessions = campaign.sessions.map((session) => ({
    ...session,
    [key]: session[key].filter((item) => item !== id),
    scenes:
      key === "locationIds"
        ? session.scenes
        : session.scenes.map((scene) => ({
            ...scene,
            [key]: scene[key].filter((item) => item !== id),
          })),
  }));
  return { notes, sessions };
}
