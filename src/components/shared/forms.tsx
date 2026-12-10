import {
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from "react";
import { ZodError } from "zod";
import { ImagePlus, Trash2 } from "lucide-react";
import { readCover } from "../../features/campaigns/cover";
import { Button } from "../ui/button";

export const field = (form: FormData, name: string) =>
  String(form.get(name) ?? "").trim();
export const numberField = (form: FormData, name: string) =>
  field(form, name) === "" ? null : Number(field(form, name));
export const lines = (value: string) =>
  value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
export const normalizeSearch = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
export const matches = (query: string, ...values: string[]) =>
  normalizeSearch(values.join(" ")).includes(normalizeSearch(query));

export function TextField({
  label,
  ...input
}: ComponentProps<"input"> & { label: string }) {
  return (
    <label>
      {label}
      <input {...input} />
    </label>
  );
}
export function TextArea({
  label,
  ...input
}: ComponentProps<"textarea"> & { label: string }) {
  return (
    <label>
      {label}
      <textarea rows={3} {...input} />
    </label>
  );
}
export function TextSelect({
  label,
  children,
  ...input
}: ComponentProps<"select"> & { label: string }) {
  return (
    <label>
      {label}
      <select aria-label={label} {...input}>
        {children}
      </select>
    </label>
  );
}
export function Check({
  label,
  ...input
}: Omit<ComponentProps<"input">, "type"> & { label: string }) {
  return (
    <label className="check-label">
      <input {...input} type="checkbox" />
      <span>{label}</span>
    </label>
  );
}
export function LinkOptions({
  label,
  name,
  available,
  selected,
}: {
  label: string;
  name: string;
  available: { id: string; name: string }[];
  selected: string[];
}) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="link-options">
        {available.length ? (
          available.map((item) => (
            <Check
              key={item.id}
              label={item.name}
              name={name}
              value={item.id}
              defaultChecked={selected.includes(item.id)}
            />
          ))
        ) : (
          <p className="muted">Nenhum registro disponível.</p>
        )}
      </div>
    </fieldset>
  );
}
export function PictureInput({
  image,
  change,
  busy,
}: {
  image: string | null;
  change: (image: string | null) => void;
  busy: (busy: boolean) => void;
}) {
  const [issue, setIssue] = useState("");
  const [reading, setReading] = useState(false);
  return (
    <div className="picture-field">
      {image && <img src={image} alt="Prévia da imagem" />}
      <label>
        <span>
          <ImagePlus size={16} /> Imagem
        </span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={reading}
          onChange={async (event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!file) return;
            setReading(true);
            busy(true);
            setIssue("");
            try {
              change(await readCover(file));
            } catch {
              setIssue("Use uma imagem PNG, JPEG ou WebP válida de até 5 MB.");
            } finally {
              setReading(false);
              busy(false);
            }
          }}
        />
      </label>
      {image && (
        <Button
          size="icon"
          aria-label="Remover imagem"
          onClick={() => change(null)}
          disabled={reading}
        >
          <Trash2 size={16} />
        </Button>
      )}
      {issue && (
        <p className="field-error" role="alert">
          {issue}
        </p>
      )}
    </div>
  );
}
export function EditForm({
  save,
  close,
  children,
  image,
  submitLabel = "Salvar",
  pending = false,
}: {
  save: (form: FormData, image: string | null) => Promise<void>;
  close: () => void;
  children?: ReactNode;
  image?: { value: string | null };
  submitLabel?: string;
  pending?: boolean;
}) {
  const [picture, setPicture] = useState(image?.value ?? null);
  const [loadingPicture, setLoadingPicture] = useState(false);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || loadingPicture || pending) return;
    const data = new FormData(event.currentTarget);
    setIssue("");
    setBusy(true);
    try {
      await save(data, picture);
      close();
    } catch (failure) {
      const message =
        failure instanceof ZodError
          ? "Confira os valores obrigatórios e os limites dos campos."
          : failure instanceof Error
            ? failure.message
            : "Não foi possível salvar.";
      setIssue(message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="stack sheet-form"
      onSubmit={(event) => void submit(event)}
      onInvalidCapture={(event) => {
        let group =
          event.target instanceof HTMLElement
            ? event.target.closest("details")
            : null;
        while (group) {
          group.open = true;
          group = group.parentElement?.closest("details") ?? null;
        }
      }}
    >
      {image && (
        <PictureInput
          image={picture}
          change={setPicture}
          busy={setLoadingPicture}
        />
      )}
      {children}
      {issue && (
        <p className="field-error" role="alert">
          {issue}
        </p>
      )}
      <div className="actions sheet-form-footer">
        <Button onClick={close}>Cancelar</Button>
        <Button
          variant="primary"
          type="submit"
          disabled={busy || loadingPicture || pending}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
