import {
  EditForm,
  field,
  TextArea,
  TextField,
} from "../../components/shared/forms";
import { makeId, type Campaign } from "../../domain/campaign";
import { noteSchema, type Note } from "../../domain/narrative";
import { useWorkspace } from "../../stores/workspace";

export function NoteForm({
  campaign,
  complete,
  close = () => undefined,
}: {
  campaign: Campaign;
  complete?: (note: Note) => void;
  close?: () => void;
}) {
  const update = useWorkspace((state) => state.update);
  return (
    <EditForm
      close={close}
      submitLabel="Salvar anotação"
      save={async (data) => {
        const body = String(data.get("body") ?? "");
        if (!body.trim())
          throw new Error("Escreva a anotação antes de salvar.");
        const note = noteSchema.parse({
          id: makeId(),
          at: new Date().toISOString(),
          title: field(data, "title"),
          body,
          links: {
            sessionIds: campaign.activeSession ? [campaign.activeSession] : [],
          },
        });
        await update(
          campaign.id,
          (current) => ({ notes: [note, ...current.notes] }),
          "Anotação registrada.",
        );
        complete?.(note);
      }}
    >
      <TextField
        name="title"
        label="Título da anotação"
        placeholder="Opcional"
        maxLength={120}
      />
      <TextArea name="body" label="Anotação" rows={5} required autoFocus />
    </EditForm>
  );
}
