import { describe, expect, it } from "vitest";
import { THEMES } from "../os/settings";
import css from "./tokens.css?raw";

// Parses each [data-theme] block of tokens.css and checks its colour pairs against WCAG AA.

function themeBlocks(source: string): Map<string, Map<string, string>> {
  const blocks = new Map<string, Map<string, string>>();
  for (const [, selector, body] of source.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const id = /data-theme="([a-z]+)"/.exec(selector!)?.[1];
    if (!id) continue;
    const tokens = new Map<string, string>();
    for (const [, name, value] of body!.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) tokens.set(name!, value!.trim());
    blocks.set(id, tokens);
  }
  return blocks;
}

/** "#rrggbb" or "rgb(r g b / a)", composited over `under` when translucent. */
function rgb(color: string, under: number[] = [255, 255, 255]): number[] {
  const hex = /^#([0-9a-f]{6})$/i.exec(color);
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1]!.slice(i, i + 2), 16));
  const m = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(color);
  if (!m) throw new Error(`Unsupported colour: ${color}`);
  const [r, g, b, a] = m.slice(1).map(Number) as [number, number, number, number];
  return [r, g, b].map((v, i) => v * a + under[i]! * (1 - a));
}

function luminance([r, g, b]: number[]): number {
  const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r!) + 0.7152 * lin(g!) + 0.0722 * lin(b!);
}

function contrast(a: number[], b: number[]): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT: [string, string][] = [
  ["ink", "paper"],
  ["ink", "chrome"],
  ["ink", "hi"],
  ["muted", "paper"],
  ["muted", "chrome"],
  ["title", "paper"],
  ["title-ink", "title"],
  ["title-off-ink", "title-off"],
  ["sel-ink", "accent"],
  ["label-ink", "label-bg"],
  ["lcd-ink", "lcd-bg"],
  ["lcd-accent", "lcd-bg"],
  ["lcd-hi", "lcd-bg"],
  ["danger", "paper"],
  ["mark-gray-ink", "mark-gray"],
  ["mark-yellow-ink", "mark-yellow"],
  ["mark-green-ink", "mark-green"],
  ["n2", "paper"],
  ["n3", "paper"],
  ["n4", "paper"],
  ["n5", "paper"],
  ["n6", "paper"],
];
const NON_TEXT: [string, string][] = [
  ["focus", "paper"],
  ["focus", "chrome"],
  ["focus", "label-bg"],
  ["focus", "title-off"],
  ["focus-on-title", "title"],
  // active vs inactive title bars must differ in lightness, not just hue
  ["title", "title-off"],
];

const blocks = themeBlocks(css);
const matcha = blocks.get("matcha")!;

describe("themes", () => {
  it("every theme in Settings has a block in tokens.css, and vice versa", () => {
    expect([...blocks.keys()].sort()).toEqual(THEMES.map((t) => t.id).sort());
  });

  it.each([...blocks.keys()])("%s defines the same tokens as matcha", (id) => {
    expect([...blocks.get(id)!.keys()].sort()).toEqual([...matcha.keys()].sort());
  });

  describe.each([...blocks.keys()])("%s", (id) => {
    const t = blocks.get(id)!;
    // Translucent label plates are checked over black, white and the theme's desk colour.
    const unders = [[0, 0, 0], [255, 255, 255], rgb(t.get("desk")!)];
    const worst = (a: string, b: string) =>
      Math.min(...unders.map((u) => contrast(rgb(t.get(a)!, u), rgb(t.get(b)!, u))));

    it.each(TEXT)("text %s on %s is at least 4.5:1", (a, b) => {
      expect(worst(a, b)).toBeGreaterThanOrEqual(4.5);
    });
    it.each(NON_TEXT)("%s against %s is at least 3:1", (a, b) => {
      expect(worst(a, b)).toBeGreaterThanOrEqual(3);
    });
  });
});
