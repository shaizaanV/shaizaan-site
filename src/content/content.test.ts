import { describe, expect, it } from "vitest";
import { midi } from "../os/audio";
import { CURSOR, ICONS } from "../os/icons";
import { songs } from "../os/songs";
import { projects } from "./projects";

describe("projects", () => {
  it("have unique, URL-safe slugs", () => {
    const slugs = projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("give every image alt text", () => {
    for (const p of projects) if (p.image) expect(p.imageAlt?.trim()).toBeTruthy();
  });
});

describe("pixel icons", () => {
  it.each(Object.entries(ICONS))("%s is 12×12 and uses only palette letters", (_name, rows) => {
    expect(rows).toHaveLength(12);
    for (const row of rows) expect(row).toMatch(/^[kawcto.]{12}$/);
  });

  it("the cursor is 12 wide", () => {
    for (const row of CURSOR) expect(row).toHaveLength(12);
  });
});

describe("songs", () => {
  it.each(songs.map((s) => [s.id, s] as const))("%s has playable notes inside its 64 steps", (_id, song) => {
    for (const [step, note, len] of [...song.lead, ...song.bass]) {
      expect(() => midi(note)).not.toThrow();
      expect(step).toBeGreaterThanOrEqual(0);
      expect(step + len).toBeLessThanOrEqual(64);
    }
    for (const chord of song.chords) for (const note of chord) expect(() => midi(note)).not.toThrow();
    for (const steps of Object.values(song.drums)) for (const s of steps) expect(s >= 0 && s < 16).toBe(true);
  });
});
