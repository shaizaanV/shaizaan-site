import { CURSOR } from "./icons";

function cursorSvg(fill: string, ink: string): string {
  const rects = CURSOR.flatMap((row, y) =>
    [...row].map((ch, x) =>
      ch === "." ? "" : `<rect x='${x}' y='${y}' width='1' height='1' fill='${ch === "k" ? ink : fill}'/>`
    )
  ).join("");
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='32' viewBox='0 0 12 16' shape-rendering='crispEdges'>${rects}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0`;
}

type Variant = "default" | "gold";

let enabled = true;
let current: Variant = "default";
const PROPS = ["--cursor", "--cursor-hand", "--cursor-grab"];

/**
 * Pixel arrow cursor; the "hand" variant is filled with the accent colour.
 * "gold" is the golden cursor the Konami code unlocks. Colours come from the current theme,
 * so call this again after the theme changes.
 */
export function setCursor(variant: Variant = "default"): void {
  current = variant;
  const root = document.documentElement.style;
  if (!enabled) {
    for (const prop of PROPS) root.removeProperty(prop);
    return;
  }
  const css = getComputedStyle(document.documentElement);
  const ink = css.getPropertyValue("--ink").trim() || "#1d2419";
  const accent = css.getPropertyValue("--accent").trim() || "#e86a92";
  const paper = css.getPropertyValue("--paper").trim() || "#ffffff";
  // Dark themes have light ink; the arrow stays dark-on-light so it shows on any wallpaper.
  const [fill, hand, outline] =
    variant === "gold"
      ? ["#f5c542", "#f5c542", "#1d2419"]
      : isLight(ink)
        ? ["#ffffff", accent, "#11131f"]
        : [paper, accent, ink];
  root.setProperty("--cursor", `${cursorSvg(fill, outline)}, default`);
  root.setProperty("--cursor-hand", `${cursorSvg(hand, outline)}, pointer`);
  root.setProperty("--cursor-grab", `${cursorSvg(hand, outline)}, grab`);
}

/** Settings > Desktop > Pixel cursor. Off = the system cursor. */
export function setPixelCursor(on: boolean): void {
  enabled = on;
  setCursor(current);
}

/** Is this "#rrggbb" colour light? (Light ink means a dark theme.) */
function isLight(color: string): boolean {
  const m = /^#([0-9a-f]{6})$/i.exec(color);
  if (!m) return false;
  const n = parseInt(m[1]!, 16);
  return (n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 140;
}

export const installCursor = () => setCursor("default");
