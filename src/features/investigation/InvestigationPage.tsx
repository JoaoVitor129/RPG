import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Link2,
  MonitorUp,
  Network,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { matches } from "../../components/shared/forms";
import { makeId, type Campaign } from "../../domain/campaign";
import {
  boardNodeSchema,
  nodeKinds,
  publicBoard,
  type BoardEdge,
  type BoardNode,
  type InvestigationBoard,
} from "../../domain/investigation";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import { boardSlide, publish } from "../presentation/channel";
import {
  CampaignRequired,
  DataRows,
  DeleteDialog,
  EditButton,
  Fields,
  ModuleHeading,
  SearchField,
} from "../sheets/shared";
import { putById } from "../sheets/changes";
import { BoardCanvas, PublicBoardView } from "./BoardCanvas";
import { EdgeEditor, NodeEditor } from "./BoardEditors";

export function InvestigationPage() {
  const campaign = useCampaign();
  return campaign ? (
    <Investigation key={campaign.id} campaign={campaign} />
  ) : (
    <div className="page-stack">
      <ModuleHeading title="Investigação" label="Operações" icon={Network} />
      <CampaignRequired />
    </div>
  );
}
type Edit =
  | { kind: "node"; value: BoardNode; existing: boolean }
  | { kind: "edge"; value: BoardEdge; existing: boolean };
type Remove = { kind: "node" | "edge"; id: string; title: string };
function Investigation({ campaign }: { campaign: Campaign }) {
  const [params, setParams] = useSearchParams();
  const [publicMode, setPublicMode] = useState(false);
  const [query, setQuery] = useState("");
  const [edit, setEdit] = useState<Edit>();
  const [deleting, setDeleting] = useState<Remove>();
  const { update, feedback } = useWorkspace();
  const board = campaign.board;
  const node = board.nodes.find((item) => item.id === params.get("node"));
  const projection = publicBoard(campaign);
  const visible = node && projection.nodes.some((item) => item.id === node.id);
  const rows = board.nodes.filter((item) =>
    matches(query, item.title, nodeKinds[item.kind]),
  );
  const select = (id: string) => setParams({ node: id }, { replace: true });
  const change = (
    transform: (current: InvestigationBoard) => InvestigationBoard,
    notice?: string,
  ) =>
    update(
      campaign.id,
      (current) => ({ board: transform(current.board) }),
      notice,
    );
  const newNode = () => {
    const position = board.nodes.length % 40;
    setEdit({
      kind: "node",
      existing: false,
      value: boardNodeSchema.parse({
        id: makeId(),
        title: "Novo nó",
        kind: "hypothesis",
        x: 72 + (position % 5) * 260,
        y: 120 + Math.floor(position / 5) * 126,
      }),
    });
  };
  const newEdge = () => {
    const from = node?.id ?? board.nodes[0]?.id;
    const to = board.nodes.find((item) => item.id !== from)?.id;
    if (!from || !to) return;
    setEdit({
      kind: "edge",
      existing: false,
      value: { id: makeId(), from, to, label: "", visible: false },
    });
  };
  return (
    <div className="page-stack">
      <ModuleHeading
        title="Investigação"
        label="Operações"
        icon={Network}
        action={publicMode ? undefined : "Novo nó"}
        add={publicMode ? undefined : newNode}
      />
      <div className="map-banner">
        <div className="actions narrative-tabs" aria-label="Visão do quadro">
          <Button
            variant={!publicMode ? "primary" : "secondary"}
            aria-pressed={!publicMode}
            onClick={() => setPublicMode(false)}
          >
            Visão do mestre
          </Button>
          <Button
            variant={publicMode ? "primary" : "secondary"}
            aria-pressed={publicMode}
            onClick={() => setPublicMode(true)}
          >
            Visão pública
          </Button>
        </div>
        <div className="actions">
          {!publicMode && (
            <Button disabled={board.nodes.length < 2} onClick={newEdge}>
              <Link2 size={15} /> Conectar nós
            </Button>
          )}
          <Button
            onClick={() => {
              publish(boardSlide(campaign));
              feedback("Quadro enviado à apresentação.");
            }}
          >
            <MonitorUp size={15} /> Exibir quadro
          </Button>
        </div>
      </div>
      {publicMode ? (
        <PublicBoardView board={projection} />
      ) : (
        <>
          <div className="map-layout investigation-layout">
            <BoardCanvas
              nodes={board.nodes}
              edges={board.edges}
              selected={node?.id}
              select={select}
              move={(id, x, y) =>
                safe(
                  change((current) => ({
                    ...current,
                    nodes: current.nodes.map((item) =>
                      item.id === id ? { ...item, x, y } : item,
                    ),
                  })),
                )
              }
            />
            <aside className="map-main">
              <section className="panel panel-section">
                <header className="section-head">
                  <h2>Nós</h2>
                  <Button
                    size="icon"
                    aria-label="Adicionar nó"
                    title="Adicionar nó"
                    onClick={newNode}
                  >
                    <Plus size={16} />
                  </Button>
                </header>
                <SearchField
                  label="Buscar nós"
                  value={query}
                  change={setQuery}
                />
                <ul className="record-list map-object-list">
                  {rows.map((item) => (
                    <li key={item.id}>
                      <button
                        aria-pressed={node?.id === item.id}
                        onClick={() => select(item.id)}
                      >
                        <span>{item.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {!rows.length && (
                  <p className="muted">Nenhum nó neste filtro.</p>
                )}
              </section>
              {node && (
                <section className="panel panel-section">
                  <header className="section-head">
                    <h2>{node.title}</h2>
                  </header>
                  <p className="eyebrow">
                    {nodeKinds[node.kind]} ·{" "}
                    {visible
                      ? "Público"
                      : node.visible
                        ? "Vínculo ainda restrito"
                        : "Só mestre"}
                  </p>
                  <DataRows
                    rows={[
                      ["Posição", node.x + ", " + node.y],
                      ["Descrição pública", node.publicText],
                      ["Mestre", node.secret],
                    ]}
                  />
                  <div className="actions">
                    <Button
                      onClick={() =>
                        safe(
                          change(
                            (current) => ({
                              ...current,
                              nodes: current.nodes.map((item) =>
                                item.id === node.id
                                  ? { ...item, visible: !item.visible }
                                  : item,
                              ),
                            }),
                            "Visibilidade atualizada.",
                          ),
                        )
                      }
                    >
                      {node.visible ? <EyeOff size={15} /> : <Eye size={15} />}{" "}
                      {node.visible ? "Ocultar nó" : "Revelar nó"}
                    </Button>
                    <EditButton
                      name={node.title}
                      onClick={() =>
                        setEdit({ kind: "node", value: node, existing: true })
                      }
                    />
                    <Button
                      size="icon"
                      aria-label={"Excluir " + node.title}
                      variant="ghost"
                      onClick={() =>
                        setDeleting({
                          kind: "node",
                          id: node.id,
                          title: node.title,
                        })
                      }
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                  {node.source?.kind === "evidence" && (
                    <Button asChild>
                      <Link
                        to={
                          "/evidencias?evidence=" +
                          encodeURIComponent(node.source.id)
                        }
                      >
                        Abrir evidência
                      </Link>
                    </Button>
                  )}
                  {node.source?.kind === "location" && (
                    <Button asChild>
                      <Link
                        to={
                          "/mapas?local=" + encodeURIComponent(node.source.id)
                        }
                      >
                        Abrir local no mapa
                      </Link>
                    </Button>
                  )}
                </section>
              )}
            </aside>
          </div>
          <section className="panel panel-section">
            <header className="section-head">
              <h2>Conexões</h2>
            </header>
            {!board.edges.length && (
              <p className="muted">Nenhuma conexão neste quadro.</p>
            )}
            {!!board.edges.length && (
              <Fields
                title={node ? "Conexões de " + node.title : "Todas as conexões"}
                open
              >
                <ul className="record-list board-edge-list">
                  {board.edges
                    .filter(
                      (edge) =>
                        !node || edge.from === node.id || edge.to === node.id,
                    )
                    .map((edge) => {
                      const from = board.nodes.find(
                          (item) => item.id === edge.from,
                        )?.title,
                        to = board.nodes.find(
                          (item) => item.id === edge.to,
                        )?.title;
                      return (
                        <li key={edge.id}>
                          <span>
                            {from} · {edge.label || "Conectado a"} · {to}
                            <small>
                              {projection.edges.some(
                                (item) => item.id === edge.id,
                              )
                                ? "Pública"
                                : "Só mestre"}
                            </small>
                          </span>
                          <div className="actions">
                            <Button
                              onClick={() =>
                                setEdit({
                                  kind: "edge",
                                  value: edge,
                                  existing: true,
                                })
                              }
                              aria-label={"Editar conexão " + from + " a " + to}
                            >
                              Editar
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label={
                                "Excluir conexão " + from + " a " + to
                              }
                              onClick={() =>
                                setDeleting({
                                  kind: "edge",
                                  id: edge.id,
                                  title: edge.label || "conexão",
                                })
                              }
                            >
                              <Trash2 size={15} />
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                </ul>
              </Fields>
            )}
          </section>
          {!!campaign.revelations.length && (
            <section className="panel panel-section">
              <Fields title="Revelações da campanha">
                <ul className="record-list">
                  {campaign.revelations.map((item, index) => (
                    <li key={index}>
                      <strong>{item.title}</strong>
                      <small>
                        {campaign.evidence
                          .filter((evidence) =>
                            item.sources.includes(evidence.id),
                          )
                          .map((evidence) => evidence.title)
                          .join(" · ")}
                      </small>
                    </li>
                  ))}
                </ul>
              </Fields>
            </section>
          )}
        </>
      )}
      {edit?.kind === "node" && (
        <NodeEditor
          node={edit.value}
          existing={edit.existing}
          campaign={campaign}
          close={() => setEdit(undefined)}
          save={async (value) => {
            await change(
              (current) => ({
                ...current,
                nodes: putById(current.nodes, value, edit.existing),
              }),
              "Nó salvo.",
            );
            select(value.id);
          }}
        />
      )}
      {edit?.kind === "edge" && (
        <EdgeEditor
          edge={edit.value}
          nodes={board.nodes}
          existing={edit.existing}
          close={() => setEdit(undefined)}
          save={(edge) =>
            change((current) => {
              if (
                !current.nodes.some((item) => item.id === edge.from) ||
                !current.nodes.some((item) => item.id === edge.to)
              )
                throw new Error("Um dos nós já foi removido.");
              return {
                ...current,
                edges: putById(current.edges, edge, edit.existing),
              };
            }, "Conexão salva.")
          }
        />
      )}
      {deleting && (
        <DeleteDialog
          name={deleting.title}
          close={() => setDeleting(undefined)}
          remove={async () => {
            await change(
              (current) =>
                deleting.kind === "node"
                  ? {
                      nodes: current.nodes.filter(
                        (item) => item.id !== deleting.id,
                      ),
                      edges: current.edges.filter(
                        (item) =>
                          item.from !== deleting.id && item.to !== deleting.id,
                      ),
                    }
                  : {
                      ...current,
                      edges: current.edges.filter(
                        (item) => item.id !== deleting.id,
                      ),
                    },
              "Registro excluído.",
            );
            if (deleting.kind === "node" && node?.id === deleting.id)
              setParams({});
          }}
        />
      )}
    </div>
  );
}
