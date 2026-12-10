import { useState, type ReactNode } from "react";
import {
  ImageIcon,
  Pencil,
  Plus,
  Search,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { numberField, TextField } from "../../components/shared/forms";
import { attributes, type Attribute } from "../../domain/sheets";

export function ModuleHeading({
  title,
  label,
  icon: Icon,
  action,
  add,
}: {
  title: string;
  label: string;
  icon: LucideIcon;
  action?: string;
  add?: () => void;
}) {
  return (
    <header className="page-heading">
      <div>
        <p className="eyebrow">
          <Icon size={15} /> {label}
        </p>
        <h1>{title}</h1>
      </div>
      {add && (
        <Button variant="primary" onClick={add}>
          <Plus size={17} /> {action}
        </Button>
      )}
    </header>
  );
}
export function CampaignRequired() {
  return (
    <div className="panel empty">
      <p>Selecione uma campanha ativa.</p>
      <Button asChild>
        <Link to="/campanhas">Abrir campanhas</Link>
      </Button>
    </div>
  );
}
export function SearchField({
  label,
  value,
  change,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
}) {
  return (
    <label className="record-search">
      <Search size={16} />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => change(event.target.value)}
      />
    </label>
  );
}
export function Portrait({
  image,
  name,
  fallback: Icon,
}: {
  image: string | null;
  name: string;
  fallback: LucideIcon;
}) {
  const [zoom, setZoom] = useState(false);
  return image ? (
    <>
      <button
        className="portrait"
        onClick={() => setZoom(true)}
        aria-label={"Ampliar imagem de " + name}
      >
        <img src={image} alt="" />
      </button>
      {zoom && (
        <Dialog title={name} close={() => setZoom(false)}>
          <img
            className="record-image-expanded"
            src={image}
            alt={"Imagem de " + name}
          />
        </Dialog>
      )}
    </>
  ) : (
    <span className="portrait empty-portrait" aria-hidden="true">
      <Icon size={21} />
    </span>
  );
}
export function ImageDialog({
  title,
  image,
  close,
}: {
  title: string;
  image: string;
  close: () => void;
}) {
  return (
    <Dialog title={title} close={close}>
      <img
        className="record-image-expanded"
        src={image}
        alt={"Imagem de " + title}
      />
    </Dialog>
  );
}
export function EditButton({
  name,
  onClick,
}: {
  name: string;
  onClick: () => void;
}) {
  return (
    <Button onClick={onClick} aria-label={"Editar " + name}>
      <Pencil size={15} /> Editar
    </Button>
  );
}
export function DeleteDialog({
  name,
  close,
  remove,
}: {
  name: string;
  close: () => void;
  remove: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState("");
  return (
    <Dialog title={"Excluir " + name} close={close}>
      <p>Confirma a exclusão do registro {name}?</p>
      {issue && (
        <p className="field-error" role="alert">
          {issue}
        </p>
      )}
      <div className="actions">
        <Button onClick={close}>Cancelar</Button>
        <Button
          variant="danger"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void remove()
              .then(close)
              .catch(() => setIssue("Não foi possível excluir o registro."))
              .finally(() => setBusy(false));
          }}
        >
          <Trash2 size={16} /> Confirmar exclusão
        </Button>
      </div>
    </Dialog>
  );
}
export function Fields({
  title,
  children,
  open = false,
}: {
  title: string;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details className="sheet-group" open={open}>
      <summary>{title}</summary>
      <div className="stack">{children}</div>
    </details>
  );
}
export function AttributeFields({
  scores,
}: {
  scores: Record<Attribute, number | null>;
}) {
  return (
    <div className="attribute-fields">
      {Object.entries(attributes).map(([key, label]) => (
        <TextField
          key={key}
          name={"attribute-" + key}
          label={label}
          type="number"
          min={0}
          max={99}
          defaultValue={scores[key as Attribute] ?? undefined}
        />
      ))}
    </div>
  );
}
export function readAttributes(
  form: FormData,
): Record<Attribute, number | null> {
  return {
    agi: numberField(form, "attribute-agi"),
    for: numberField(form, "attribute-for"),
    int: numberField(form, "attribute-int"),
    pre: numberField(form, "attribute-pre"),
    vig: numberField(form, "attribute-vig"),
  };
}
export function DataRows({
  rows,
}: {
  rows: [string, string | number | null | undefined][];
}) {
  const visible = rows.filter(
    ([, value]) => value !== "" && value !== null && value !== undefined,
  );
  return (
    visible.length > 0 && (
      <dl className="data-rows">
        {visible.map(([title, value]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    )
  );
}
export function NoRecords({ text }: { text: string }) {
  return (
    <div className="panel empty">
      <ImageIcon size={22} />
      <p>{text}</p>
    </div>
  );
}
