import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { Button } from "../../components/ui/button";
import { documentSchema, type EvidenceDocument } from "../../domain/evidence";
import { database, type PublicMedia } from "../../infrastructure/database";

const names = {
  "audio/x-wav": "audio/wav",
  "audio/wave": "audio/wav",
} as const;
async function readDocument(file: File): Promise<EvidenceDocument> {
  if (file.size === 0 || file.size > 10_000_000)
    throw new Error("Selecione um arquivo de até 10 MB.");
  const mime =
    file.type in names ? names[file.type as keyof typeof names] : file.type;
  if (mime === "application/pdf") {
    const header = await file.slice(0, 5).text();
    if (header !== "%PDF-")
      throw new Error("O conteúdo do arquivo não parece ser um PDF válido.");
  }
  if (!documentSchema.shape.mime.safeParse(mime).success)
    throw new Error("Use um PDF, TXT, MP3, OGG ou WAV.");
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(new Error("O arquivo não pôde ser lido."));
    reader.readAsDataURL(file);
  });
  return documentSchema.parse({ name: file.name, mime, data });
}
export function AttachmentInput({
  value,
  change,
  busy,
  audioOnly = false,
}: {
  value: EvidenceDocument | null;
  change: (value: EvidenceDocument | null) => void;
  busy: (value: boolean) => void;
  audioOnly?: boolean;
}) {
  const [issue, setIssue] = useState("");
  const [reading, setReading] = useState(false);
  return (
    <div className="stack">
      <label>
        {audioOnly ? "Trilha sonora" : "Documento ou gravação"}
        <input
          type="file"
          accept={audioOnly ? ".mp3,.ogg,.wav" : ".pdf,.txt,.mp3,.ogg,.wav"}
          disabled={reading}
          onChange={async (event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!file) return;
            setIssue("");
            setReading(true);
            busy(true);
            try {
              const document = await readDocument(file);
              if (audioOnly && !document.mime.startsWith("audio/"))
                throw new Error("Escolha uma faixa MP3, OGG ou WAV.");
              change(document);
            } catch (error) {
              setIssue(
                error instanceof Error ? error.message : "Erro ao ler arquivo.",
              );
            } finally {
              setReading(false);
              busy(false);
            }
          }}
        />
      </label>
      {value && (
        <div className="actions">
          <span>{value.name}</span>
          <Button
            size="icon"
            aria-label={
              audioOnly ? "Remover trilha sonora" : "Remover documento"
            }
            disabled={reading}
            onClick={() => change(null)}
          >
            <X size={16} />
          </Button>
        </div>
      )}
      {issue && (
        <p className="field-error" role="alert">
          {issue}
        </p>
      )}
    </div>
  );
}
function useDocumentUrl(document: EvidenceDocument | null) {
  const [entry, setEntry] = useState<{
    document: EvidenceDocument;
    url: string;
  }>();
  useEffect(() => {
    if (!document) return;
    try {
      const bytes = Uint8Array.from(atob(document.data), (char) =>
        char.charCodeAt(0),
      );
      const url = URL.createObjectURL(
        new Blob([bytes], { type: document.mime }),
      );
      setEntry({ document, url });
      return () => URL.revokeObjectURL(url);
    } catch {
      return;
    }
  }, [document]);
  return entry?.document === document ? entry.url : undefined;
}

export function EvidenceMedia({
  image,
  document,
  title,
}: {
  image: string | null;
  document: EvidenceDocument | null;
  title: string;
}) {
  const url = useDocumentUrl(document);
  return (
    <div className="evidence-media">
      {image && <img src={image} alt={"Imagem de " + title} />}
      {document && url && (
        <div className="stack attachment-view">
          {document.mime.startsWith("audio/") && (
            <audio
              aria-label={document.name}
              controls
              src={url}
              preload="metadata"
            />
          )}
          <Button asChild>
            <a href={url} download={document.name}>
              <Download size={16} /> {document.name}
            </a>
          </Button>
        </div>
      )}
    </div>
  );
}
export function PublicEvidenceMedia({
  mediaId,
  title,
}: {
  mediaId: string;
  title: string;
}) {
  const [media, setMedia] = useState<PublicMedia>();
  useEffect(() => {
    let live = true;
    void database.publicMedia
      .get(mediaId)
      .then((value) => {
        if (live) setMedia(value);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [mediaId]);
  return media?.id === mediaId ? (
    <EvidenceMedia
      image={media.image}
      document={media.document}
      title={title}
    />
  ) : null;
}
