import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";

type Point = { x: number; y: number };
const initial = { x: 0, y: 0, zoom: 1 };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const limit = (value: number) => Math.max(1, Math.min(8, value));

export function Surface({
  src,
  alt,
  children,
  className = "",
}: {
  src: string;
  alt: string;
  children?: ReactNode;
  className?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const points = useRef(new Map<number, Point>());
  const [camera, setCamera] = useState(initial);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [size, setSize] = useState({ width: 1536, height: 1024 });
  const [missing, setMissing] = useState("");
  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      setBox({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    function wheel(event: WheelEvent) {
      event.preventDefault();
      const rect = node!.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      setCamera((current) => {
        const zoom = limit(current.zoom * (event.deltaY < 0 ? 1.16 : 1 / 1.16));
        if (zoom === 1) return initial;
        const scale = zoom / current.zoom;
        return {
          zoom,
          x: x - (x - current.x) * scale,
          y: y - (y - current.y) * scale,
        };
      });
    }
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, []);

  const zoom = (ratio: number) =>
    setCamera((current) => {
      const next = limit(current.zoom * ratio);
      return next === 1
        ? initial
        : {
            zoom: next,
            x: (current.x * next) / current.zoom,
            y: (current.y * next) / current.zoom,
          };
    });
  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || (event.target as HTMLElement).closest("button"))
      return;
    const point = { x: event.clientX, y: event.clientY };
    points.current.set(event.pointerId, point);
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const previous = points.current.get(event.pointerId);
    if (!previous) return;
    const point = { x: event.clientX, y: event.clientY };
    points.current.set(event.pointerId, point);
    const other = [...points.current].find(
      ([id]) => id !== event.pointerId,
    )?.[1];
    if (other) {
      const before = distance(other, previous);
      if (before > 0) zoom(distance(other, point) / before);
    } else {
      setCamera((current) =>
        current.zoom === 1
          ? current
          : {
              ...current,
              x: current.x + point.x - previous.x,
              y: current.y + point.y - previous.y,
            },
      );
    }
  }
  const fit = Math.min(box.width / size.width, box.height / size.height);
  return (
    <div className={"surface " + className}>
      <div
        className="surface-viewport"
        ref={frame}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={(event) => points.current.delete(event.pointerId)}
        onLostPointerCapture={(event) => points.current.delete(event.pointerId)}
      >
        {missing === src ? (
          <p className="asset-missing">Imagem indisponível</p>
        ) : (
          <div
            className="surface-art"
            style={{
              width: size.width * fit,
              height: size.height * fit,
              transform: `translate(-50%, -50%) translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`,
            }}
          >
            <img
              key={src}
              src={src}
              alt={alt}
              draggable={false}
              onError={() => setMissing(src)}
              onLoad={(event) =>
                setSize({
                  width: event.currentTarget.naturalWidth,
                  height: event.currentTarget.naturalHeight,
                })
              }
            />
            {children}
          </div>
        )}
      </div>
      <div className="zoom-controls" role="group" aria-label="Enquadramento">
        <button
          type="button"
          title="Diminuir zoom"
          aria-label="Diminuir zoom"
          disabled={camera.zoom <= 1}
          onClick={() => zoom(1 / 1.35)}
        >
          <Minus size={18} />
        </button>
        <output aria-label="Zoom">{Math.round(camera.zoom * 100)}%</output>
        <button
          type="button"
          title="Aumentar zoom"
          aria-label="Aumentar zoom"
          disabled={camera.zoom >= 8}
          onClick={() => zoom(1.35)}
        >
          <Plus size={18} />
        </button>
        <button
          type="button"
          title="Restaurar enquadramento"
          aria-label="Restaurar enquadramento"
          onClick={() => setCamera(initial)}
        >
          <RotateCcw size={17} />
        </button>
      </div>
    </div>
  );
}
