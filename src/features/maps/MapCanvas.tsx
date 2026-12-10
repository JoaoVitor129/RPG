import { useEffect, useMemo, useRef, useState } from "react";
import type Konva from "konva";
import {
  Circle,
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  Stage,
  Text,
} from "react-konva";
import {
  Crosshair,
  Hand,
  Maximize,
  Minus,
  MousePointer2,
  Plus,
  RotateCcw,
  Ruler,
  Square,
  SquareDashed,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import {
  fogged,
  fogRegion,
  mapDistance,
  percentagePoint,
  worldPoint,
  type BattleMap,
  type FogArea,
  type Location,
  type MapPoint,
} from "../../domain/cartography";
import {
  canvasFor,
  drawGrid,
  fogMask,
  illustratedMapLeft,
  mapBackground,
} from "./mapArtwork";
import { useCanvasViewport } from "./useCanvasViewport";

export type MapTarget = { kind: "marker" | "token"; id: string };
export type Placement = MapTarget["kind"];
type Tool = "select" | "pan" | "hide" | "reveal" | "measure";
const tools = [
  ["select", "Selecionar", MousePointer2],
  ["pan", "Mover mapa", Hand],
  ["hide", "Ocultar região", Square],
  ["reveal", "Revelar região", SquareDashed],
  ["measure", "Medir", Ruler],
] as const;
const instructions = {
  select: "Arraste tokens e marcadores para reposicioná-los.",
  pan: "Arraste o mapa para navegar.",
  hide: "Marque os dois cantos da região a ocultar.",
  reveal: "Marque os dois cantos da região a revelar.",
  measure: "Marque o início e o fim da distância.",
} as const;

export function MapCanvas({
  map,
  locations,
  selection,
  placing,
  select,
  move,
  place,
  fogChange,
  fogControls,
}: {
  map: BattleMap;
  locations: Location[];
  selection?: MapTarget;
  placing?: Placement;
  select: (item: MapTarget) => void;
  move: (item: MapTarget, point: MapPoint) => void;
  place: (kind: Placement, point: MapPoint) => void;
  fogChange: (area: FogArea) => void;
  fogControls?: React.ReactNode;
}) {
  const [fullArt, setFullArt] = useState(false);
  const legendWidth = illustratedMapLeft(map);
  const left = fullArt ? 0 : legendWidth;
  const view = useCanvasViewport({
    width: map.width,
    height: map.height,
    left,
  });
  const group = useRef<Konva.Group>(null);
  const [tool, setTool] = useState<Tool>("select");
  const [expanded, setExpanded] = useState(false);
  const [showFog, setShowFog] = useState(true);
  const [art, setArt] = useState<HTMLCanvasElement>();
  const [artError, setArtError] = useState(false);
  const [first, setFirst] = useState<MapPoint>();
  const [hover, setHover] = useState<MapPoint>();
  const [measure, setMeasure] = useState<{ a: MapPoint; b: MapPoint }>();
  const [note, setNote] = useState("");
  const { width, height, image, style } = map;
  useEffect(() => {
    let active = true;
    void mapBackground({ width, height, image, style })
      .then((canvas) => {
        if (active) {
          setArt(canvas);
          setArtError(false);
        }
      })
      .catch(() => {
        if (active) {
          setArt(undefined);
          setArtError(true);
        }
      });
    return () => {
      active = false;
    };
  }, [width, height, image, style]);
  useEffect(() => {
    if (!expanded) return;
    const handle = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [expanded]);
  const fog = useMemo(
    () => fogMask({ width, height, fog: map.fog }),
    [width, height, map.fog],
  );
  const grid = useMemo(() => {
    const canvas = canvasFor({ width, height });
    drawGrid(canvas.getContext("2d")!, { width, height, grid: map.grid });
    return canvas;
  }, [width, height, map.grid]);
  const current = placing ? "select" : tool;
  function chooseTool(value: Tool) {
    setTool(value);
    setFirst(undefined);
    setHover(undefined);
    setMeasure(undefined);
    setNote("");
  }
  const getPoint = () => {
    const pointer = view.pointer(group.current);
    if (
      !pointer ||
      pointer.x < left ||
      pointer.y < 0 ||
      pointer.x > width ||
      pointer.y > height
    )
      return null;
    return percentagePoint(map, pointer);
  };
  function clickCanvas() {
    const point = getPoint();
    if (!point) return;
    if (placing) {
      place(placing, point);
      chooseTool("select");
      return;
    }
    if (current === "select" || current === "pan") return;
    if (!first) {
      setFirst(point);
      setHover(point);
      setMeasure(undefined);
      setNote("");
      return;
    }
    if (current === "measure") setMeasure({ a: first, b: point });
    else {
      const region = fogRegion(first, point, current);
      if (region) fogChange(region);
      else {
        setNote("Os dois cantos precisam formar uma área.");
        return;
      }
    }
    setFirst(undefined);
    setHover(undefined);
    setNote("");
  }
  const line =
    measure ??
    (current === "measure" && first && hover
      ? { a: first, b: hover }
      : undefined);
  const draft =
    current !== "measure" && first && hover
      ? {
          x: (Math.min(first.x, hover.x) * width) / 100,
          y: (Math.min(first.y, hover.y) * height) / 100,
          width: (Math.abs(first.x - hover.x) * width) / 100,
          height: (Math.abs(first.y - hover.y) * height) / 100,
        }
      : undefined;
  const unit = (value: number) =>
    new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(value) +
    " " +
    map.grid.label;
  const canSelect = !placing && current === "select";
  return (
    <section
      className={"panel map-workspace" + (expanded ? " map-expanded" : "")}
    >
      <div className="canvas-toolbar">
        <div className="actions">
          {tools.map(([value, label, Icon]) => (
            <Button
              key={value}
              size="icon"
              title={label}
              aria-label={label}
              aria-pressed={!placing && tool === value}
              variant={!placing && tool === value ? "primary" : "secondary"}
              onClick={() => chooseTool(value)}
              disabled={Boolean(placing)}
            >
              <Icon size={16} />
            </Button>
          ))}
        </div>
        <div className="actions">
          <Button
            size="icon"
            title="Diminuir zoom"
            aria-label="Diminuir zoom"
            onClick={() => view.zoomAt(1 / 1.25)}
          >
            <Minus size={16} />
          </Button>
          <span className="canvas-zoom">{Math.round(view.zoom * 100)}%</span>
          <Button
            size="icon"
            title="Aumentar zoom"
            aria-label="Aumentar zoom"
            onClick={() => view.zoomAt(1.25)}
          >
            <Plus size={16} />
          </Button>
          <Button
            size="icon"
            title="Enquadrar mapa"
            aria-label="Enquadrar mapa"
            onClick={view.reset}
          >
            <RotateCcw size={15} />
          </Button>
          <Button
            size="icon"
            title={expanded ? "Sair da tela cheia" : "Tela cheia"}
            aria-label={expanded ? "Sair da tela cheia" : "Tela cheia"}
            onClick={() => setExpanded((value) => !value)}
          >
            <Maximize size={15} />
          </Button>
        </div>
      </div>
      {fogControls}
      <div
        ref={view.ref}
        className={"map-viewport tool-" + current}
        role="img"
        aria-label={"Mapa interativo: " + map.name}
      >
        <Stage
          ref={view.stage}
          width={view.size.width}
          height={view.size.height}
          onWheel={view.wheel}
          onClick={clickCanvas}
          onTap={clickCanvas}
          onMouseMove={() => {
            if (first) {
              const point = getPoint();
              if (point) setHover(point);
            }
          }}
        >
          <Layer>
            <Group
              ref={group}
              x={view.offset.x}
              y={view.offset.y}
              scaleX={view.scale}
              scaleY={view.scale}
              clipX={left}
              clipWidth={width - left}
              clipHeight={height}
              draggable={!placing && current === "pan"}
              onDragEnd={view.panEnd}
            >
              <Rect width={width} height={height} fill="#28242a" />
              {art && (
                <KonvaImage
                  image={art}
                  width={width}
                  height={height}
                  listening={false}
                />
              )}
              {map.grid.enabled && (
                <KonvaImage image={grid} listening={false} />
              )}
              {showFog && (
                <KonvaImage image={fog} opacity={0.7} listening={false} />
              )}
              {(
                [
                  ["marker", map.markers],
                  ["token", map.tokens],
                ] as const
              ).flatMap(([kind, items]) =>
                items.map((item) => {
                  const target = { kind, id: item.id };
                  const active =
                    selection?.kind === kind && selection.id === item.id;
                  const isPrivate =
                    item.hidden ||
                    ("locationId" in item &&
                      locations.some(
                        (place) => place.id === item.locationId && place.hidden,
                      ));
                  const pos = worldPoint(map, item);
                  return (
                    <Group
                      key={kind + item.id}
                      {...pos}
                      draggable={canSelect}
                      onClick={() => {
                        if (canSelect) select(target);
                      }}
                      onTap={() => {
                        if (canSelect) select(target);
                      }}
                      onDragEnd={(event) => {
                        if (!canSelect) return;
                        const point = percentagePoint(map, {
                          x: Math.max(left, event.target.x()),
                          y: event.target.y(),
                        });
                        event.target.position(worldPoint(map, point));
                        move(target, point);
                        select(target);
                      }}
                    >
                      <Circle
                        radius={kind === "token" ? 17 : 10}
                        fill={item.color}
                        stroke={active ? "#fff2ca" : "#f5dfcb"}
                        strokeWidth={active ? 4 : 2}
                        dash={isPrivate ? [4, 3] : undefined}
                        opacity={fogged(item, map.fog) && showFog ? 0.72 : 1}
                      />
                      <Text
                        text={item.label}
                        fill="#fff0d9"
                        stroke="#1f191b"
                        strokeWidth={3.5}
                        fillAfterStrokeEnabled
                        x={-100}
                        y={kind === "token" ? 23 : -34}
                        width={200}
                        fontSize={16}
                        wrap="none"
                        ellipsis
                        align="center"
                        fontStyle="bold"
                        listening={false}
                      />
                    </Group>
                  );
                }),
              )}
              {draft && (
                <Rect
                  {...draft}
                  fill={current === "hide" ? "#b744545c" : "#9eaa646b"}
                  stroke="#ecd396"
                  dash={[6, 4]}
                  strokeWidth={2}
                  listening={false}
                />
              )}
              {line && (
                <MeasureLine
                  map={map}
                  a={line.a}
                  b={line.b}
                  label={unit(mapDistance(map, line.a, line.b))}
                />
              )}
            </Group>
          </Layer>
        </Stage>
      </div>
      <footer className="canvas-status">
        <span>
          {placing
            ? "Clique ou toque na posição do " +
              (placing === "token" ? "token." : "marcador.")
            : note || instructions[current]}
        </span>
        {artError && <span role="alert">Imagem indisponível.</span>}
        {line && (
          <strong>
            <Crosshair size={14} />
            {unit(mapDistance(map, line.a, line.b))}
          </strong>
        )}
        <label>
          <input
            type="checkbox"
            checked={showFog}
            onChange={(event) => setShowFog(event.target.checked)}
          />{" "}
          Ver neblina
        </label>
        {legendWidth > 0 && (
          <button
            type="button"
            onClick={() => {
              setFullArt(!fullArt);
              view.reset();
              chooseTool(current);
            }}
          >
            {fullArt ? "Ocultar legenda impressa" : "Ver arte original"}
          </button>
        )}
      </footer>
    </section>
  );
}
function MeasureLine({
  map,
  a,
  b,
  label,
}: {
  map: BattleMap;
  a: MapPoint;
  b: MapPoint;
  label: string;
}) {
  const start = worldPoint(map, a),
    end = worldPoint(map, b);
  return (
    <Group listening={false}>
      <Line
        points={[start.x, start.y, end.x, end.y]}
        stroke="#f3d995"
        strokeWidth={3}
        dash={[10, 5]}
      />
      <Circle {...start} radius={4} fill="#f3d995" />
      <Circle {...end} radius={4} fill="#f3d995" />
      <Text
        x={(start.x + end.x) / 2 - 55}
        y={(start.y + end.y) / 2 - 23}
        text={label}
        fontSize={18}
        fontStyle="bold"
        width={110}
        align="center"
        fill="#ffe6a4"
        stroke="#1a1519"
        strokeWidth={4}
        fillAfterStrokeEnabled
      />
    </Group>
  );
}
