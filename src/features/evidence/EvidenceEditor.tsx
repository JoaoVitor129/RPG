import { useState } from "react";
import { Dialog } from "../../components/ui/dialog";
import {
  Check,
  EditForm,
  field,
  LinkOptions,
  numberField,
  TextArea,
  TextField,
  TextSelect,
} from "../../components/shared/forms";
import type { Campaign } from "../../domain/campaign";
import {
  evidenceSchema,
  evidenceTypes,
  type Evidence,
} from "../../domain/evidence";
import { Fields } from "../sheets/shared";
import { AttachmentInput } from "./media";

export function EvidenceEditor({
  evidence,
  campaign,
  existing,
  close,
  save,
}: {
  evidence: Evidence;
  campaign: Campaign;
  existing: boolean;
  close: () => void;
  save: (evidence: Evidence, revelations: string[]) => Promise<void>;
}) {
  const [document, setDocument] = useState(evidence.document);
  const [reading, setReading] = useState(false);
  const types = Array.from(new Set([...evidenceTypes, evidence.type])).filter(
    Boolean,
  );
  return (
    <Dialog
      title={existing ? "Editar " + evidence.title : "Nova evidência"}
      close={close}
    >
      <EditForm
        image={{ value: evidence.image }}
        close={close}
        submitLabel="Salvar evidência"
        pending={reading}
        save={async (data, image) => {
          const record = evidenceSchema.parse({
            ...evidence,
            title: field(data, "title"),
            type: field(data, "type"),
            publicText: field(data, "publicText"),
            secret: field(data, "secret"),
            discovered: data.has("discovered"),
            revealed: evidence.revealed,
            image,
            document,
            shareMedia: data.has("shareMedia"),
            locationId: field(data, "location") || null,
            npcId: field(data, "npc") || null,
            sessionId: field(data, "session") || null,
            suggestedTest: field(data, "test"),
            difficulty: numberField(data, "difficulty"),
            notes: field(data, "notes"),
            discovery: field(data, "discovery"),
          });
          await save(record, data.getAll("revelations").map(String));
        }}
      >
        <div className="form-grid">
          <TextField
            label="Título"
            name="title"
            required
            maxLength={120}
            defaultValue={evidence.title}
            autoFocus
          />
          <TextSelect
            label="Tipo de evidência"
            name="type"
            defaultValue={evidence.type}
          >
            {types.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </TextSelect>
        </div>
        <TextArea
          label="Descrição pública"
          name="publicText"
          defaultValue={evidence.publicText}
        />
        <TextArea
          label="Informações secretas"
          name="secret"
          defaultValue={evidence.secret}
        />
        <Check
          label="Marcar como descoberta"
          name="discovered"
          defaultChecked={evidence.discovered}
          disabled={evidence.revealed}
        />
        <Fields title="Arquivos" open>
          <AttachmentInput
            value={document}
            change={setDocument}
            busy={setReading}
          />
          <Check
            label="Incluir imagem e documento ao apresentar"
            name="shareMedia"
            defaultChecked={evidence.shareMedia}
          />
        </Fields>
        <Fields title="Descoberta e vínculos">
          <div className="form-grid">
            <TextSelect
              label="Local de descoberta"
              name="location"
              defaultValue={evidence.locationId ?? ""}
            >
              <option value="">Sem local</option>
              {campaign.locations.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </TextSelect>
            <TextSelect
              label="NPC relacionado"
              name="npc"
              defaultValue={evidence.npcId ?? ""}
            >
              <option value="">Sem NPC</option>
              {campaign.npcs.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </TextSelect>
            <TextSelect
              label="Sessão relacionada"
              name="session"
              defaultValue={evidence.sessionId ?? ""}
            >
              <option value="">Sem sessão</option>
              {campaign.sessions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </TextSelect>
            <TextField
              label="Teste sugerido"
              name="test"
              defaultValue={evidence.suggestedTest}
            />
            <TextField
              label="DT sugerida"
              name="difficulty"
              type="number"
              min={0}
              defaultValue={evidence.difficulty ?? undefined}
            />
          </div>
          <LinkOptions
            label="Revelações associadas"
            name="revelations"
            available={campaign.revelations.map((item, index) => ({
              id: String(index),
              name: item.title,
            }))}
            selected={campaign.revelations.flatMap((item, index) =>
              item.sources.includes(evidence.id) ? [String(index)] : [],
            )}
          />
          <TextArea
            label="Onde encontrar · Mestre"
            name="discovery"
            defaultValue={evidence.discovery}
          />
          <TextArea
            label="Informações complementares do mestre"
            name="notes"
            defaultValue={evidence.notes}
          />
        </Fields>
      </EditForm>
    </Dialog>
  );
}
