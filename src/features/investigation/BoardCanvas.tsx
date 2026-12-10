import { useState } from "react";
import { Arrow, Group, Layer, Rect, Stage, Text } from "react-konva";
import { Hand, Minus, MousePointer2, Plus, RotateCcw } from "lucide-react";
import { Button } from "../../components/ui/button";
import {
  boardSize,
  nodeKinds,
  nodeSize,
  type BoardEdge,
  type BoardNode,
  type PublicBoard,
} from "../../domain/investigation";
import { useCanvasViewport } from "../maps/useCanvasViewport";

type DrawingNode = Pick<BoardNode, "id" | "title" | "kind" | "x" | "y"> & {
  visible?: boolean;
};
type DrawingEdge = Pick<BoardEdge, "id" | "from" | "to" | "label"> & {
  visible?: boolean;
};
const nodeColors = {
  person: "#a66054",
  location: "#a9834e",
  document: "#ba7955",
  object: "#8d774e",
  event: "#9c665f",
  creature: "#9163a5",
  hypothesis: "#668086",
  revelation: "#cc846e",
} as const;
const offsetX = nodeSize.width / 2,
  offsetY = nodeSize.height / 2;

export function BoardCanvas({
  nodes,
  edges,
  selected,
  select,
  move,
}: {
  nodes: DrawingNode[];
  edges: DrawingEdge[];
  selected?: string;
  select?: (id: string) => void;
  move?: (id: string, x: number, y: number) => void;
}) {
  const view = useCanvasViewport(boardSize);
  const [pan, setPan] = useState(!move);
  const [moving, setMoving] = useState<{ id: string; x: number; y: number }>();
  const positions = new Map(
    nodes.map((node) => [
      node.id,
      moving?.id === node.id ? { ...node, ...moving } : node,
    ]),
  );
  return (
    <section className="panel board-workspace">
      <div className="canvas-toolbar">
        <div className="actions">
          {move && (
            <>
              <Button
                size="icon"
                title="Organizar nós"
                aria-label="Organizar nós"
                aria-pressed={!pan}
                variant={!pan ? "primary" : "secondary"}
                onClick={() => setPan(false)}
              >
                <MousePointer2 size={16} />
              </Button>
              <Button
                size="icon"
                title="Mover quadro"
                aria-label="Mover quadro"
                aria-pressed={pan}
                variant={pan ? "primary" : "secondary"}
                onClick={() => setPan(true)}
              >
                <Hand size={16} />
              </Button>
            </>
          )}
        </div>
        <div className="actions">
          <Button
            size="icon"
            title="Diminuir zoom do quadro"
            aria-label="Diminuir zoom do quadro"
            onClick={() => view.zoomAt(1 / 1.25)}
          >
            <Minus size={16} />
          </Button>
          <span className="canvas-zoom">{Math.round(view.zoom * 100)}%</span>
          <Button
            size="icon"
            title="Aumentar zoom do quadro"
            aria-label="Aumentar zoom do quadro"
            onClick={() => view.zoomAt(1.25)}
          >
            <Plus size={16} />
          </Button>
          <Button
            size="icon"
            title="Enquadrar quadro"
            aria-label="Enquadrar quadro"
            onClick={view.reset}
          >
            <RotateCcw size={15} />
          </Button>
        </div>
      </div>
      <div
        className={"board-viewport" + (pan ? " tool-pan" : "")}
        ref={view.ref}
        role="img"
        aria-label="Quadro visual de investigação"
      >
        <Stage
          ref={view.stage}
          width={view.size.width}
          height={view.size.height}
          onWheel={view.wheel}
        >
          <Layer>
            <Group
              x={view.offset.x}
              y={view.offset.y}
              scaleX={view.scale}
              scaleY={view.scale}
              draggable={pan}
              onDragEnd={view.panEnd}
            >
              <Rect
                width={boardSize.width}
                height={boardSize.height}
                fill="#201c21"
                stroke="#64453d"
                strokeWidth={3}
                cornerRadius={10}
              />
              <Rect
                x={26}
                y={26}
                width={boardSize.width - 52}
                height={boardSize.height - 52}
                stroke="#4d353777"
                dash={[8, 7]}
                strokeWidth={2}
                cornerRadius={8}
                listening={false}
              />
              {edges.map((edge) => {
                const start = positions.get(edge.from),
                  end = positions.get(edge.to);
                if (!start || !end) return null;
                const a = { x: start.x + offsetX, y: start.y + offsetY },
                  b = { x: end.x + offsetX, y: end.y + offsetY };
                const dx = b.x - a.x,
                  dy = b.y - a.y;
                if (!dx && !dy) return null;
                const ratio = Math.min(
                  0.45,
                  offsetX / Math.max(Math.abs(dx), 0.001),
                  offsetY / Math.max(Math.abs(dy), 0.001),
                );
                const x0 = a.x + dx * ratio,
                  y0 = a.y + dy * ratio,
                  x1 = b.x - dx * ratio,
                  y1 = b.y - dy * ratio;
                const color = edge.visible === false ? "#9e6561" : "#d29a84";
                return (
                  <Group key={edge.id} listening={false}>
                    <Arrow
                      points={[x0, y0, x1, y1]}
                      stroke={color}
                      fill={color}
                      strokeWidth={3.5}
                      pointerLength={10}
                      pointerWidth={9}
                      dash={edge.visible === false ? [10, 7] : undefined}
                    />
                    {edge.label && (
                      <Text
                        x={(x0 + x1) / 2 - 82}
                        y={(y0 + y1) / 2 - 14}
                        width={164}
                        text={edge.label}
                        align="center"
                        fontSize={17}
                        fill="#edcbb8"
                        stroke="#201c21"
                        strokeWidth={5}
                        fillAfterStrokeEnabled
                        wrap="none"
                        ellipsis
                      />
                    )}
                  </Group>
                );
              })}
              {nodes.map((node) => {
                const chosen = selected === node.id;
                const color = nodeColors[node.kind];
                return (
                  <Group
                    key={node.id}
                    x={node.x}
                    y={node.y}
                    draggable={Boolean(move) && !pan}
                    onClick={() => {
                      if (!pan) select?.(node.id);
                    }}
                    onTap={() => {
                      if (!pan) select?.(node.id);
                    }}
                    onDragMove={(event) => {
                      const x = Math.max(
                        10,
                        Math.min(
                          boardSize.width - nodeSize.width - 10,
                          event.target.x(),
                        ),
                      );
                      const y = Math.max(
                        10,
                        Math.min(
                          boardSize.height - nodeSize.height - 10,
                          event.target.y(),
                        ),
                      );
                      event.target.position({ x, y });
                      setMoving({ id: node.id, x, y });
                    }}
                    onDragEnd={(event) => {
                      const x = Math.round(event.target.x()),
                        y = Math.round(event.target.y());
                      event.target.position({ x, y });
                      setMoving(undefined);
                      move?.(node.id, x, y);
                      select?.(node.id);
                    }}
                  >
                    <Rect
                      width={nodeSize.width}
                      height={nodeSize.height}
                      fill={chosen ? "#47313a" : "#342833"}
                      stroke={chosen ? "#ffe1bb" : color}
                      strokeWidth={chosen ? 4 : 2}
                      cornerRadius={8}
                    />
                    <Rect
                      x={10}
                      y={11}
                      width={6}
                      height={13}
                      cornerRadius={2}
                      fill={color}
                      listening={false}
                    />
                    <Text
                      x={23}
                      y={9}
                      width={166}
                      text={nodeKinds[node.kind].toUpperCase()}
                      fontSize={14}
                      fontStyle="bold"
                      fill="#d7a794"
                      listening={false}
                    />
                    <Text
                      x={11}
                      y={33}
                      width={176}
                      height={47}
                      text={node.title}
                      fontSize={19}
                      fontStyle="bold"
                      lineHeight={1.12}
                      wrap="word"
                      ellipsis
                      fill="#f2e3d7"
                      listening={false}
                    />
                  </Group>
                );
              })}
            </Group>
          </Layer>
        </Stage>
      </div>
      <footer className="canvas-status">
        <span>
          {pan
            ? "Arraste para navegar."
            : "Arraste os nós para reorganizar o quadro."}
        </span>
        <span>
          {nodes.length} nós · {edges.length} conexões
        </span>
      </footer>
    </section>
  );
}

export function PublicBoardView({ board }: { board: PublicBoard }) {
  if (!board.nodes.length)
    return <p className="muted">Nenhum nó revelado para os jogadores.</p>;
  return (
    <div className="public-board-layout">
      <BoardCanvas nodes={board.nodes} edges={board.edges} />
      <div className="public-nodes">
        <ul className="record-list" aria-label="Nós revelados">
          {board.nodes.map((node) => (
            <li key={node.id}>
              <strong>{node.title}</strong>
              {node.publicText && (
                <p className="evidence-text">{node.publicText}</p>
              )}
            </li>
          ))}
        </ul>
        {board.edges.length > 0 && (
          <ul className="record-list" aria-label="Conexões reveladas">
            {board.edges.map((edge) => {
              const from = board.nodes.find((node) => node.id === edge.from),
                to = board.nodes.find((node) => node.id === edge.to);
              return (
                <li key={edge.id}>
                  {from?.title} · {edge.label || "Conectado a"} · {to?.title}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
