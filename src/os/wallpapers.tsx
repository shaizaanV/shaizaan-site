import { memo } from "react";
import type { ThemeId } from "./settings";

// Pixel-art desktop scenes, one per theme. Each is drawn on a 192x108 grid and scaled up with
// crisp edges. Within a drawing pass, pixels of one colour merge into a single <path>, so a scene
// is a few dozen DOM nodes; passes paint in order (call layer() before anything that must go on
// top). Everything is deterministic (seeded random), so a scene looks the same every visit.

const W = 192;
const H = 108;

class Canvas {
  layers = new Map<string, string[]>();
  private pass = 0;

  /** Everything drawn after this paints over everything drawn before. */
  layer(): void {
    this.pass++;
  }

  rect(color: string, x: number, y: number, w = 1, h = 1): void {
    if (w <= 0 || h <= 0) return;
    const key = `${this.pass}|${color}`;
    let layer = this.layers.get(key);
    if (!layer) this.layers.set(key, (layer = []));
    layer.push(`M${x} ${y}h${w}v${h}h${-w}z`);
  }

  /** A filled pixel circle. */
  disc(color: string, cx: number, cy: number, r: number): void {
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r - y * y) + 0.35);
      this.rect(color, cx - half, cy + y, half * 2 + 1, 1);
    }
  }

  /** Horizontal bands down to `until` (the last colour fills the rest), dithered where two meet. */
  sky(colors: string[], until: number): void {
    const band = Math.ceil(until / colors.length);
    this.rect(colors[colors.length - 1]!, 0, 0, W, H);
    colors.forEach((color, i) => {
      this.rect(color, 0, i * band, W, band);
      const next = colors[i + 1];
      if (next) for (let x = i % 2; x < W; x += 2) this.rect(next, x, (i + 1) * band - 1);
    });
  }

  /** Fills from a height function down to the bottom: hills. */
  ridge(color: string, top: (x: number) => number): void {
    for (let x = 0; x < W; x++) {
      const y = Math.round(top(x));
      this.rect(color, x, y, 1, H - y);
    }
  }
}

function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function matcha(c: Canvas): void {
  c.sky(["#f4f7e6", "#e9f1d6", "#dbe8c3", "#cfe0b2"], 64);
  c.layer();
  c.disc("#f6ecb4", 152, 24, 11);
  c.disc("#fff8dc", 152, 24, 8);
  c.layer();
  c.ridge("#bcd5a0", (x) => 56 + 6 * Math.sin(x / 17) + 3 * Math.sin(x / 7 + 1));
  c.ridge("#9cc07f", (x) => 68 + 7 * Math.sin(x / 23 + 2) + 2 * Math.sin(x / 5));
  const near = (x: number) => 82 + 5 * Math.sin(x / 29 + 4);
  c.ridge("#73a355", near);
  // rows of tea bushes following the slope
  c.layer();
  for (let row = 0; row < 7; row++)
    for (let x = (row % 2) * 3; x < W; x += 6) c.rect("#5c8a43", x, Math.round(near(x)) + 3 + row * 4, 4, 1);
}

function midnight(c: Canvas): void {
  const rand = seeded(7);
  c.sky(["#0a0f2e", "#10173f", "#172050", "#1f2a63"], 78);
  c.layer();
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rand() * W);
    const y = Math.floor(rand() * 60);
    const color = ["#ffffff", "#ffd166", "#9fb3ff"][i % 3]!;
    c.rect(color, x, y);
    if (i % 11 === 0) {
      c.rect(color, x - 1, y);
      c.rect(color, x + 1, y);
      c.rect(color, x, y - 1);
      c.rect(color, x, y + 1);
    }
  }
  c.layer();
  c.disc("#f4f1d0", 158, 12, 7);
  c.layer();
  c.disc("#0a0f2e", 162, 9, 6); // a bite out of the moon makes it a crescent (inside the top sky band)
  const windows: [number, number, string][] = [];
  for (const [color, minH, maxH, seed, lit] of [
    ["#1b2352", 22, 42, 3, false],
    ["#0c1131", 12, 30, 5, true],
  ] as const) {
    const r = seeded(seed);
    c.layer();
    for (let x = -4; x < W;) {
      const w = 6 + Math.floor(r() * 10);
      const h = minH + Math.floor(r() * (maxH - minH));
      c.rect(color, x, H - h, w, h);
      if (lit)
        for (let wy = H - h + 3; wy < H - 2; wy += 3)
          for (let wx = x + 2; wx < x + w - 1; wx += 3)
            if (r() < 0.3) windows.push([wx, wy, r() < 0.8 ? "#ffd166" : "#8e9bff"]);
      x += w + 1;
    }
  }
  c.layer();
  for (const [x, y, color] of windows) c.rect(color, x, y);
}

function sakura(c: Canvas): void {
  const rand = seeded(11);
  c.sky(["#fdeaf1", "#fbdbe6", "#f8cbdb", "#f4bcd0"], 84);
  c.layer();
  c.ridge("#efb1c6", (x) => 80 + 5 * Math.sin(x / 26 + 1));
  c.ridge("#e59ab4", (x) => 94 + 3 * Math.sin(x / 15));
  // a branch reaching in from the top right
  const branch: [number, number][] = [
    [196, 6],
    [160, 16],
    [130, 20],
    [104, 32],
    [84, 36],
  ];
  const twig: [number, number][] = [
    [140, 18],
    [124, 6],
  ];
  c.layer();
  for (const path of [branch, twig])
    for (let i = 0; i < path.length - 1; i++) {
      const [x1, y1] = path[i]!;
      const [x2, y2] = path[i + 1]!;
      const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
      const thick = path === branch ? 3 - Math.floor((i / path.length) * 2) : 2;
      for (let s = 0; s <= steps; s++)
        c.rect(
          "#5b3a42",
          Math.round(x1 + ((x2 - x1) * s) / steps),
          Math.round(y1 + ((y2 - y1) * s) / steps),
          thick,
          thick
        );
    }
  c.layer();
  const flower = (x: number, y: number) => {
    c.rect("#ffb7cf", x - 1, y, 3, 1);
    c.rect("#ffb7cf", x, y - 1, 1, 3);
    c.rect("#e2557f", x, y);
  };
  for (const [bx, by] of [...branch, ...twig, [148, 12], [116, 26], [96, 38]] as [number, number][])
    for (let k = 0; k < 6; k++) flower(bx + Math.floor(rand() * 13) - 6, by + Math.floor(rand() * 9) - 3);
  for (let i = 0; i < 46; i++)
    c.rect(i % 2 ? "#ff9cbc" : "#ffc6d8", Math.floor(rand() * W), 20 + Math.floor(rand() * 84), 2, 1);
}

function terminal(c: Canvas): void {
  const rand = seeded(3);
  const horizon = 60;
  c.rect("#020702", 0, 0, W, H);
  c.layer();
  for (let i = 0; i < 40; i++) c.rect("#1f7a33", Math.floor(rand() * W), Math.floor(rand() * (horizon - 20)));
  // a striped half-sun sitting on the horizon
  for (let y = -14; y <= 0; y++) {
    if (y > -11 && (y + 14) % 3 === 0) continue;
    const half = Math.floor(Math.sqrt(196 - y * y));
    c.rect(y < -8 ? "#5cff85" : "#2fbf55", 96 - half, horizon + y, half * 2 + 1, 1);
  }
  c.rect("#0b2a10", 0, horizon - 2, W, 2);
  c.rect("#5cff85", 0, horizon, W, 1);
  // the floor: lines rushing towards you, and rays from the vanishing point
  for (let k = 1; horizon + k * k * 0.7 < H; k++) c.rect("#1f7a33", 0, Math.round(horizon + k * k * 0.7), W, 1);
  for (let bx = -240; bx <= W + 240; bx += 24)
    for (let y = horizon + 4; y < H; y++) {
      const t = (y - horizon) / (H - horizon);
      c.rect("#1f7a33", Math.round(96 + (bx - 96) * t), y);
    }
  c.layer();
  for (let y = 0; y < H; y += 2) c.rect("rgb(0 0 0 / 0.35)", 0, y, W, 1); // scanlines
}

function classic(c: Canvas): void {
  c.rect("#2f7f80", 0, 0, W, H);
  c.sky(["#2a7475", "#2c7a7b", "#2f7f80"], 48);
  c.layer();
  const cloud = (x: number, y: number, s: number) => {
    c.rect("#d6eeee", x + 2 * s, y + 3 * s, 12 * s, 2 * s);
    c.rect("#ffffff", x + s, y + 2 * s, 12 * s, 2 * s);
    c.rect("#ffffff", x + 3 * s, y, 5 * s, 3 * s);
    c.rect("#ffffff", x + 7 * s, y + s, 4 * s, 2 * s);
  };
  cloud(18, 14, 2);
  cloud(120, 8, 1);
  cloud(150, 30, 2);
  cloud(70, 44, 1);
  cloud(30, 66, 1);
  cloud(132, 74, 2);
}

const DRAW: Record<ThemeId, (c: Canvas) => void> = { matcha, midnight, sakura, terminal, classic };

export const WALLPAPERS: { id: ThemeId; label: string }[] = [
  { id: "matcha", label: "Tea fields" },
  { id: "midnight", label: "Night city" },
  { id: "sakura", label: "Cherry branch" },
  { id: "terminal", label: "Neon grid" },
  { id: "classic", label: "Clouds" },
];

const cache = new Map<ThemeId, [string, string][]>();
function layers(id: ThemeId): [string, string][] {
  let out = cache.get(id);
  if (!out) {
    const c = new Canvas();
    DRAW[id](c);
    out = [...c.layers].map(([key, parts]) => [key, parts.join("")]);
    cache.set(id, out);
  }
  return out;
}

/** A scene that covers its box, anchored to the bottom so the horizon survives any aspect ratio. */
export const Wallpaper = memo(function Wallpaper({ id, className }: { id: ThemeId; className?: string }) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {layers(id).map(([key, d]) => (
        <path key={key} fill={key.slice(key.indexOf("|") + 1)} d={d} />
      ))}
    </svg>
  );
});
