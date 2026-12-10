import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import {
  EditForm,
  field,
  lines,
  LinkOptions,
  numberField,
  TextArea,
  TextField,
} from "../../components/shared/forms";
import { makeId, type Campaign } from "../../domain/campaign";
import {
  sceneSchema,
  sessionSchema,
  type Scene,
  type Session,
} from "../../domain/narrative";
import { AttachmentInput } from "../evidence/media";
import { Fields } from "../sheets/shared";

export function SessionEditor({
  session,
  existing,
  campaign,
  close,
  save,
}: {
  session: Session;
  existing: boolean;
  campaign: Campaign;
  close: () => void;
  save: (item: Session) => Promise<void>;
}) {
  return (
    <Dialog title={existing ? "Editar sessão" : "Nova sessão"} close={close}>
      <EditForm
        close={close}
        submitLabel="Salvar sessão"
        save={(data) =>
          save(
            sessionSchema.parse({
              ...session,
              title: field(data, "title"),
              number: numberField(data, "number"),
              date: field(data, "date") || null,
              summary: field(data, "summary"),
              introduction: field(data, "intro"),
              objectives: lines(field(data, "objectives")),
              scheduledEvents: field(data, "events"),
              plannedCombats: field(data, "combats"),
              masterNotes: field(data, "notes"),
              recap: field(data, "recap"),
              npcIds: data.getAll("npcs"),
              locationIds: data.getAll("locations"),
              evidenceIds: data.getAll("evidence"),
            }),
          )
        }
      >
        <TextField
          name="title"
          label="Título da sessão"
          required
          maxLength={120}
          defaultValue={session.title}
          autoFocus
        />
        <div className="form-grid">
          <TextField
            name="number"
            label="Número da sessão"
            type="number"
            min={1}
            required
            defaultValue={session.number}
          />
          <TextField
            name="date"
            label="Data da sessão"
            type="date"
            defaultValue={session.date ?? undefined}
          />
        </div>
        <TextArea
          name="summary"
          label="Resumo"
          defaultValue={session.summary}
        />
        <TextArea
          name="intro"
          label="Introdução narrada"
          defaultValue={session.introduction}
        />
        <TextArea
          name="objectives"
          label="Objetivos (um por linha)"
          defaultValue={session.objectives.join("\n")}
        />
        <Fields title="Planejamento">
          <TextArea
            name="events"
            label="Eventos programados"
            defaultValue={session.scheduledEvents}
          />
          <TextArea
            name="combats"
            label="Combates previstos"
            defaultValue={session.plannedCombats}
          />
          <LinkOptions
            name="npcs"
            label="NPCs envolvidos"
            available={campaign.npcs}
            selected={session.npcIds}
          />
          <LinkOptions
            name="locations"
            label="Locais"
            available={campaign.locations}
            selected={session.locationIds}
          />
          <LinkOptions
            name="evidence"
            label="Evidências"
            available={campaign.evidence.map((item) => ({
              id: item.id,
              name: item.title,
            }))}
            selected={session.evidenceIds}
          />
        </Fields>
        <Fields title="Caderno da sessão">
          <TextArea
            name="notes"
            label="Anotações do mestre"
            defaultValue={session.masterNotes}
          />
          <TextArea
            name="recap"
            label="Resumo pós-sessão"
            defaultValue={session.recap}
          />
        </Fields>
      </EditForm>
    </Dialog>
  );
}

export function SceneEditor({
  scene,
  existing,
  campaign,
  close,
  save,
}: {
  scene: Scene;
  existing: boolean;
  campaign: Campaign;
  close: () => void;
  save: (item: Scene) => Promise<void>;
}) {
  const [soundtrack, setSoundtrack] = useState(scene.soundtrack);
  const [reading, setReading] = useState(false);
  const [tests, setTests] = useState(scene.tests);
  return (
    <Dialog title={existing ? "Editar cena" : "Nova cena"} close={close}>
      <EditForm
        image={{ value: scene.image }}
        close={close}
        pending={reading}
        submitLabel="Salvar cena"
        save={async (data, image) => {
          await save(
            sceneSchema.parse({
              ...scene,
              title: field(data, "title"),
              master: field(data, "master"),
              readAloud: field(data, "read"),
              image,
              soundtrack,
              npcIds: data.getAll("npcs"),
              evidenceIds: data.getAll("evidence"),
              tests: tests.map((test) => ({
                id: test.id,
                name: field(data, "test-" + test.id),
                difficulty: numberField(data, "dt-" + test.id),
                success: field(data, "success-" + test.id),
                failure: field(data, "failure-" + test.id),
              })),
            }),
          );
        }}
      >
        <TextField
          name="title"
          label="Título da cena"
          required
          maxLength={120}
          defaultValue={scene.title}
          autoFocus
        />
        <TextArea
          name="master"
          label="Descrição para o mestre"
          defaultValue={scene.master}
        />
        <TextArea
          name="read"
          label="Texto para leitura"
          defaultValue={scene.readAloud}
        />
        <AttachmentInput
          value={soundtrack}
          change={setSoundtrack}
          busy={setReading}
          audioOnly
        />
        <Fields title="NPCs e pistas">
          <LinkOptions
            name="npcs"
            label="NPCs relacionados"
            available={campaign.npcs}
            selected={scene.npcIds}
          />
          <LinkOptions
            name="evidence"
            label="Pistas relacionadas"
            available={campaign.evidence.map((item) => ({
              id: item.id,
              name: item.title,
            }))}
            selected={scene.evidenceIds}
          />
        </Fields>
        <Fields title="Testes sugeridos" open>
          {tests.map((test) => (
            <fieldset className="stack" key={test.id}>
              <legend>Teste</legend>
              <div className="form-grid">
                <TextField
                  name={"test-" + test.id}
                  label="Nome do teste"
                  required
                  maxLength={120}
                  defaultValue={test.name}
                />
                <TextField
                  name={"dt-" + test.id}
                  label="DT"
                  type="number"
                  min={0}
                  defaultValue={test.difficulty ?? undefined}
                />
              </div>
              <TextArea
                name={"success-" + test.id}
                label="Consequências de sucesso"
                defaultValue={test.success}
              />
              <TextArea
                name={"failure-" + test.id}
                label="Consequências de falha"
                defaultValue={test.failure}
              />
              <Button
                size="icon"
                aria-label="Remover teste"
                onClick={() =>
                  setTests((items) =>
                    items.filter((item) => item.id !== test.id),
                  )
                }
              >
                <Trash2 size={15} />
              </Button>
            </fieldset>
          ))}
          <Button
            onClick={() =>
              setTests((items) => [
                ...items,
                {
                  id: makeId(),
                  name: "",
                  difficulty: null,
                  success: "",
                  failure: "",
                },
              ])
            }
          >
            <Plus size={15} /> Adicionar teste
          </Button>
        </Fields>
      </EditForm>
    </Dialog>
  );
}
