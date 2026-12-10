import { useState } from "react";
import { Dialog } from "../../components/ui/dialog";
import {
  Check,
  EditForm,
  field,
  numberField,
  TextArea,
  TextField,
  TextSelect,
} from "../../components/shared/forms";
import type { Campaign } from "../../domain/campaign";
import {
  boardEdgeSchema,
  boardNodeSchema,
  boardSize,
  nodeKinds,
  nodeSize,
  type BoardEdge,
  type BoardNode,
} from "../../domain/investigation";

const types = {
  person: ["agent", "npc"],
  location: ["location"],
  document: ["evidence"],
  object: ["item", "evidence"],
  event: ["timeline"],
  creature: ["creature"],
  hypothesis: [],
  revelation: [],
} as const;
const names = {
  agent: "Agente",
  npc: "NPC",
  location: "Local",
  evidence: "Evidência",
  item: "Item",
  timeline: "Acontecimento",
  creature: "Criatura",
} as const;

export function NodeEditor({
  node,
  existing,
  campaign,
  close,
  save,
}: {
  node: BoardNode;
  existing: boolean;
  campaign: Campaign;
  close: () => void;
  save: (node: BoardNode) => Promise<void>;
}) {
  const [kind, setKind] = useState(node.kind);
  const [source, setSource] = useState(
    node.source ? node.source.kind + ":" + node.source.id : "",
  );
  const choices = [
    ...campaign.agents.map((item) => ({
      kind: "agent" as const,
      id: item.id,
      name: item.name,
    })),
    ...campaign.npcs.map((item) => ({
      kind: "npc" as const,
      id: item.id,
      name: item.name,
    })),
    ...campaign.locations.map((item) => ({
      kind: "location" as const,
      id: item.id,
      name: item.name,
    })),
    ...campaign.evidence.map((item) => ({
      kind: "evidence" as const,
      id: item.id,
      name: item.title,
    })),
    ...campaign.items.map((item) => ({
      kind: "item" as const,
      id: item.id,
      name: item.name,
    })),
    ...campaign.timeline.map((item) => ({
      kind: "timeline" as const,
      id: item.id,
      name: item.title,
    })),
    ...campaign.creatures.map((item) => ({
      kind: "creature" as const,
      id: item.id,
      name: item.name,
    })),
  ].filter((item) => (types[kind] as readonly string[]).includes(item.kind));
  return (
    <Dialog title={existing ? "Editar nó" : "Novo nó"} close={close}>
      <EditForm
        close={close}
        submitLabel="Salvar nó"
        save={(data) => {
          const target = choices.find(
            (item) => item.kind + ":" + item.id === source,
          );
          return save(
            boardNodeSchema.parse({
              ...node,
              title: field(data, "title") || target?.name || "Novo nó",
              kind,
              x: numberField(data, "x"),
              y: numberField(data, "y"),
              source: target ? { kind: target.kind, id: target.id } : null,
              visible: data.has("visible"),
              publicText: field(data, "publicText"),
              secret: field(data, "secret"),
            }),
          );
        }}
      >
        <div className="form-grid">
          <TextField
            name="title"
            label="Título do nó"
            maxLength={120}
            placeholder="Título do registro vinculado"
            defaultValue={node.title === "Novo nó" ? "" : node.title}
            autoFocus
          />
          <TextSelect
            label="Tipo de nó"
            value={kind}
            onChange={(event) => {
              setKind(event.target.value as BoardNode["kind"]);
              setSource("");
            }}
          >
            {Object.entries(nodeKinds).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </TextSelect>
        </div>
        {choices.length > 0 && (
          <TextSelect
            label="Registro vinculado"
            value={source}
            onChange={(event) => setSource(event.target.value)}
          >
            <option value="">Sem vínculo</option>
            {choices.map((item) => (
              <option
                key={item.kind + item.id}
                value={item.kind + ":" + item.id}
              >
                {names[item.kind]} · {item.name}
              </option>
            ))}
          </TextSelect>
        )}
        <TextArea
          name="publicText"
          label="Descrição pública do nó"
          defaultValue={node.publicText}
        />
        <TextArea
          name="secret"
          label="Informações do mestre"
          defaultValue={node.secret}
        />
        <Check
          name="visible"
          label="Revelar nó aos jogadores"
          defaultChecked={node.visible}
        />
        <div className="form-grid">
          <TextField
            label="Posição X do nó"
            name="x"
            type="number"
            min={0}
            max={boardSize.width - nodeSize.width}
            required
            defaultValue={Math.min(node.x, boardSize.width - nodeSize.width)}
          />
          <TextField
            label="Posição Y do nó"
            name="y"
            type="number"
            min={0}
            max={boardSize.height - nodeSize.height}
            required
            defaultValue={Math.min(node.y, boardSize.height - nodeSize.height)}
          />
        </div>
      </EditForm>
    </Dialog>
  );
}

export function EdgeEditor({
  edge,
  nodes,
  existing,
  close,
  save,
}: {
  edge: BoardEdge;
  nodes: BoardNode[];
  existing: boolean;
  close: () => void;
  save: (edge: BoardEdge) => Promise<void>;
}) {
  return (
    <Dialog title={existing ? "Editar conexão" : "Conectar nós"} close={close}>
      <EditForm
        close={close}
        submitLabel="Salvar conexão"
        save={async (data) => {
          const next = boardEdgeSchema.safeParse({
            ...edge,
            from: field(data, "from"),
            to: field(data, "to"),
            label: field(data, "label"),
            visible: data.has("visible"),
          });
          if (!next.success)
            throw new Error("Escolha dois nós diferentes para a conexão.");
          await save(next.data);
        }}
      >
        <div className="form-grid">
          <TextSelect
            name="from"
            label="Nó de origem"
            defaultValue={edge.from}
            required
          >
            {nodes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </TextSelect>
          <TextSelect
            name="to"
            label="Nó de destino"
            defaultValue={edge.to}
            required
          >
            {nodes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </TextSelect>
        </div>
        <TextField
          name="label"
          label="Relação"
          maxLength={120}
          defaultValue={edge.label}
          placeholder="Ex.: esteve em"
        />
        <Check
          name="visible"
          label="Revelar conexão aos jogadores"
          defaultChecked={edge.visible}
        />
        <p className="muted">
          Uma conexão pública aparece quando os dois nós também estão revelados.
        </p>
      </EditForm>
    </Dialog>
  );
}
