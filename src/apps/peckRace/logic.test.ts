import { describe, expect, it } from "vitest";
import { START, accuracy, chickenDone, chickenFinishMs, press, typable, wordsPerMinute } from "./logic";
import { LANGUAGES } from "./snippets";

describe("typable", () => {
  it("skips indentation after a newline, keeps everything else", () => {
    const code = "if x:\n    y = 1\n\nz";
    const keys = typable(code);
    expect(keys.map((i) => code[i]).join("")).toBe("if x:\ny = 1\n\nz");
  });

  it("keeps spaces in the middle of a line", () => {
    expect(typable("a b").length).toBe(3);
  });
});

describe("press", () => {
  const code = "ab\n  c";
  const keys = typable(code);

  it("advances on the right key, and jumps the indentation after Enter", () => {
    let p = START;
    for (const ch of "ab\nc") p = press(code, keys, p, ch);
    expect(p).toEqual({ done: 4, mistakes: 0 });
  });

  it("counts a wrong key as a mistake without moving", () => {
    const p = press(code, keys, START, "x");
    expect(p).toEqual({ done: 0, mistakes: 1 });
    expect(accuracy({ done: 3, mistakes: 1 })).toBe(75);
  });

  it("accepts \\r for Enter and ignores keys after the end", () => {
    let p = START;
    for (const ch of "ab\rc") p = press(code, keys, p, ch);
    expect(press(code, keys, p, "z")).toBe(p);
  });
});

describe("timing", () => {
  it("the chicken types wpm × 5 characters a minute", () => {
    expect(chickenDone(1000, 60, 60_000)).toBe(300);
    expect(chickenDone(100, 60, 60_000)).toBe(100);
    expect(chickenDone(100, 60, -5)).toBe(0);
    expect(chickenFinishMs(300, 60)).toBe(60_000);
  });

  it("words per minute counts 5 characters as a word", () => {
    expect(wordsPerMinute(250, 60_000)).toBe(50);
    expect(wordsPerMinute(10, 0)).toBe(0);
  });
});

describe("snippets", () => {
  it.each(LANGUAGES.flatMap((l) => l.snippets.map((s) => [`${l.label}: ${s.title}`, s.code] as const)))(
    "%s is a good length with no tabs or trailing spaces",
    (_name, code) => {
      const n = typable(code).length;
      expect(n).toBeGreaterThanOrEqual(40);
      expect(n).toBeLessThanOrEqual(250);
      expect(code).not.toMatch(/\t| +\n| +$/);
    }
  );
});
