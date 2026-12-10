import {
  publicMapMarks,
  type BattleMap,
  type Location,
} from "../../domain/cartography";

export type MapArt = Pick<BattleMap, "width" | "height" | "image" | "style">;

export function illustratedMapLeft(
  map: Pick<BattleMap, "id" | "width" | "image">,
) {
  const builtIn =
    (map.id === "santa-aurora-dia" &&
      map.image?.length === 1260903 &&
      map.image.endsWith("OCSSdkAA")) ||
    (map.id === "santa-aurora-noite" &&
      map.image?.length === 984587 &&
      map.image.endsWith("KR8AAA="));
  // The legend is printed into the original 1536 px artwork. Clip the view
  // instead of rewriting coordinates for existing fog, markers and tokens.
  return builtIn ? Math.round((420 / 1536) * map.width) : 0;
}

export function canvasFor(size: { width: number; height: number }) {
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  return canvas;
}
function path(
  ctx: CanvasRenderingContext2D,
  points: number[][],
  stroke: string,
  width: number,
) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
}
function schemaArt(ctx: CanvasRenderingContext2D, map: MapArt) {
  ctx.save();
  ctx.scale(map.width / 1200, map.height / 760);
  const shade = ctx.createLinearGradient(0, 0, 1200, 760);
  shade.addColorStop(0, "#342f27");
  shade.addColorStop(1, "#191c19");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1200, 760);
  if (map.style === "harvest") {
    let seed = 122;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const ground = ctx.createRadialGradient(520, 380, 0, 520, 380, 760);
    ground.addColorStop(0, "#61513a");
    ground.addColorStop(1, "#282f24");
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, 1200, 760);
    for (let i = 0; i < 9000; i++) {
      const x = random() * 1200,
        y = random() * 760;
      ctx.fillStyle = i % 3 ? "#e2c99713" : "#10141032";
      ctx.fillRect(x, y, 1 + random() * 4, 1 + random() * 2);
    }
    for (let level = 0; level < 17; level++) {
      const points = [];
      for (let x = -10; x < 1210; x += 18) {
        const y =
          level * 49 +
          28 * Math.sin(x / 110 + level * 0.14) +
          15 * Math.cos(x / 53 - level * 0.25);
        points.push([x, y]);
      }
      path(ctx, points, "#c4ac6f29", 1.2);
    }
    const river = [
      [706, -15],
      [705, 82],
      [643, 146],
      [618, 211],
      [670, 269],
      [688, 330],
      [667, 378],
      [696, 429],
      [780, 478],
      [822, 557],
      [817, 634],
      [872, 777],
    ];
    path(ctx, river, "#162d2d", 19);
    path(ctx, river, "#64796a", 9);
    path(ctx, river, "#9ca48b5a", 2);
    const roads = [
      [
        [-10, 686],
        [106, 646],
        [167, 622],
        [270, 571],
        [386, 520],
        [465, 497],
        [552, 434],
        [643, 439],
        [750, 437],
        [892, 419],
        [1000, 396],
        [1210, 375],
      ],
      [
        [329, 231],
        [381, 290],
        [458, 315],
        [483, 386],
        [552, 434],
        [548, 512],
        [558, 592],
        [584, 760],
      ],
      [
        [458, 315],
        [577, 291],
        [679, 298],
        [758, 260],
        [807, 226],
        [936, 214],
      ],
      [
        [388, 520],
        [373, 454],
        [429, 404],
        [483, 386],
        [575, 368],
        [635, 371],
      ],
      [
        [552, 434],
        [507, 451],
        [548, 512],
        [632, 514],
        [641, 460],
        [643, 439],
      ],
    ];
    for (const points of roads) {
      path(ctx, points, "#3a2d21", 17);
      path(ctx, points, "#b39365", 10);
      path(ctx, points, "#dcc18d58", 2);
    }
    for (let i = 0; i < 55; i++) {
      const x = 336 + random() * 350,
        y = 288 + random() * 298;
      if (i % 3 === 0 && x > 485 && y > 398 && y < 477) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((random() - 0.5) * 1.1);
      ctx.fillStyle = i % 2 ? "#79664c" : "#93765b";
      ctx.strokeStyle = "#392f28";
      ctx.lineWidth = 1;
      const w = 8 + random() * 17,
        h = 5 + random() * 12;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.strokeRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    }
    for (let x = 834; x < 1015; x += 17)
      for (let y = 340; y < 475; y += 16) {
        ctx.beginPath();
        ctx.ellipse(
          x + (y - 380) * 0.18,
          y,
          4 + random() * 2,
          3 + random() * 2,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fillStyle = random() > 0.5 ? "#79815a" : "#374c34";
        ctx.fill();
      }
  } else {
    for (let x = 0; x < 1200; x += 80)
      path(
        ctx,
        [
          [x, 0],
          [x, 760],
        ],
        "#c6af7616",
        1,
      );
    for (let y = 0; y < 760; y += 80)
      path(
        ctx,
        [
          [0, y],
          [1200, y],
        ],
        "#c6af7616",
        1,
      );
  }
  path(
    ctx,
    [
      [24, 24],
      [1176, 24],
      [1176, 736],
      [24, 736],
      [24, 24],
    ],
    "#c5a7757c",
    2,
  );
  path(
    ctx,
    [
      [1121, 110],
      [1135, 65],
      [1149, 110],
      [1135, 104],
      [1121, 110],
    ],
    "#e4ceb0",
    2,
  );
  ctx.font = "bold 17px Georgia";
  ctx.textAlign = "center";
  ctx.fillStyle = "#e4ceb0";
  ctx.fillText("N", 1135, 54);
  ctx.restore();
}

export async function mapBackground(map: MapArt) {
  const canvas = canvasFor(map),
    ctx = canvas.getContext("2d")!;
  if (map.image) {
    const image = new Image();
    image.src = map.image;
    await image.decode();
    ctx.fillStyle = "#16151a";
    ctx.fillRect(0, 0, map.width, map.height);
    // The stored scene ratio follows the image for normal uploads. Containment
    // also preserves the original artwork for exceptionally wide panoramas.
    const scale = Math.min(
      map.width / image.naturalWidth,
      map.height / image.naturalHeight,
    );
    const width = image.naturalWidth * scale,
      height = image.naturalHeight * scale;
    ctx.drawImage(
      image,
      (map.width - width) / 2,
      (map.height - height) / 2,
      width,
      height,
    );
  } else schemaArt(ctx, map);
  return canvas;
}

export function fogMask(map: Pick<BattleMap, "width" | "height" | "fog">) {
  const canvas = canvasFor(map),
    ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#09090d";
  if (map.fog.base === "hidden") ctx.fillRect(0, 0, map.width, map.height);
  for (const area of map.fog.areas) {
    ctx.globalCompositeOperation =
      area.mode === "reveal" ? "destination-out" : "source-over";
    ctx.fillRect(
      (area.x * map.width) / 100,
      (area.y * map.height) / 100,
      (area.width * map.width) / 100,
      (area.height * map.height) / 100,
    );
  }
  return canvas;
}

export function drawGrid(
  ctx: CanvasRenderingContext2D,
  map: Pick<BattleMap, "width" | "height" | "grid">,
) {
  if (!map.grid.enabled) return;
  ctx.fillStyle = "#ecded147";
  for (let x = map.grid.size; x < map.width; x += map.grid.size)
    ctx.fillRect(x, 0, 1, map.height);
  for (let y = map.grid.size; y < map.height; y += map.grid.size)
    ctx.fillRect(0, y, map.width, 1);
}

export async function publicMapImage(map: BattleMap, locations: Location[]) {
  const canvas = await mapBackground(map),
    ctx = canvas.getContext("2d")!;
  drawGrid(ctx, map);
  ctx.drawImage(fogMask(map), 0, 0);
  const { markers: visibleMarkers, tokens: visibleTokens } = publicMapMarks(
    map,
    locations,
  );
  const left = illustratedMapLeft(map);
  const inFrame = (point: { x: number }) => (point.x * map.width) / 100 >= left;
  const markers = visibleMarkers.filter(inFrame);
  const tokens = visibleTokens.filter(inFrame);
  for (const [kind, items] of [
    ["marker", markers],
    ["token", tokens],
  ] as const) {
    for (const item of items) {
      const x = (item.x * map.width) / 100,
        y = (item.y * map.height) / 100;
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.arc(0, 0, kind === "token" ? 16 : 10, 0, Math.PI * 2);
      ctx.fillStyle = item.color;
      ctx.fill();
      ctx.strokeStyle = "#f6e6d4";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.font = "bold 17px Segoe UI";
      ctx.strokeStyle = "#16141af5";
      ctx.lineWidth = 5;
      const label =
        item.label.length > 36 ? item.label.slice(0, 35) + "…" : item.label;
      ctx.strokeText(label, 0, -24);
      ctx.fillStyle = "#f5e4d3";
      ctx.fillText(label, 0, -24);
      ctx.restore();
    }
  }
  const frame = left
    ? canvasFor({ width: map.width - left, height: map.height })
    : canvas;
  if (left) frame.getContext("2d")!.drawImage(canvas, -left, 0);
  return { image: frame.toDataURL("image/webp", 0.86), markers, tokens };
}
