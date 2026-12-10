import { useEffect, useRef, useState } from "react";
import type Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";

export type ViewPoint = { x: number; y: number };
const initialCamera = { zoom: 1, x: 0, y: 0 };
export function useCanvasViewport(world: {
  width: number;
  height: number;
  left?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const stage = useRef<Konva.Stage>(null);
  const [size, setSize] = useState({ width: 640, height: 440 });
  const [camera, setCamera] = useState(initialCamera);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const resize = () => {
      const rect = element.getBoundingClientRect();
      setSize({
        width: Math.max(1, Math.floor(rect.width)),
        height: Math.max(1, Math.floor(rect.height)),
      });
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const left = world.left ?? 0;
  const fit = Math.min(
    size.width / (world.width - left),
    size.height / world.height,
  );
  const scale = fit * camera.zoom;
  const center = {
    x: (size.width - (world.width + left) * scale) / 2,
    y: (size.height - world.height * scale) / 2,
  };
  const offset = { x: center.x + camera.x, y: center.y + camera.y };
  const zoomAt = (
    factor: number,
    anchor: ViewPoint = { x: size.width / 2, y: size.height / 2 },
  ) => {
    setCamera((current) => {
      const zoom = Math.max(0.45, Math.min(6, current.zoom * factor));
      const before = fit * current.zoom,
        after = fit * zoom;
      const oldX = (size.width - (world.width + left) * before) / 2 + current.x;
      const oldY = (size.height - world.height * before) / 2 + current.y;
      return {
        zoom,
        x:
          anchor.x -
          ((anchor.x - oldX) * after) / before -
          (size.width - (world.width + left) * after) / 2,
        y:
          anchor.y -
          ((anchor.y - oldY) * after) / before -
          (size.height - world.height * after) / 2,
      };
    });
  };
  function wheel(event: KonvaEventObject<WheelEvent>) {
    event.evt.preventDefault();
    zoomAt(
      event.evt.deltaY < 0 ? 1.16 : 1 / 1.16,
      stage.current?.getPointerPosition() ?? undefined,
    );
  }
  function panEnd(event: KonvaEventObject<DragEvent>) {
    if (event.target !== event.currentTarget) return;
    setCamera((current) => ({
      ...current,
      x: event.target.x() - center.x,
      y: event.target.y() - center.y,
    }));
  }
  function pointer(group?: Konva.Group | null): ViewPoint | null {
    if (group) return group.getRelativePointerPosition();
    const point = stage.current?.getPointerPosition();
    return point
      ? { x: (point.x - offset.x) / scale, y: (point.y - offset.y) / scale }
      : null;
  }
  return {
    ref,
    stage,
    size,
    offset,
    scale,
    zoom: camera.zoom,
    zoomAt,
    wheel,
    panEnd,
    pointer,
    reset: () => setCamera(initialCamera),
  };
}
