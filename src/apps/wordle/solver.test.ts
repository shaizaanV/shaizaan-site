import { describe, expect, it } from "vitest";
import {
  OPENING_PICKS,
  SOLVED,
  decode,
  encode,
  entropy,
  filterCandidates,
  getPattern,
  rankGuesses,
  type Mark,
} from "./solver";
import { WORDS } from "./words";

const RYG = "RYG";
const toRyg = (code: number) =>
  decode(code)
    .map((m) => RYG[m])
    .join("");
const fromRyg = (s: string) => encode([...s].map((c) => RYG.indexOf(c) as Mark));

// Expected results from the original Python get_pattern(), double letters first.
const PYTHON_PATTERNS: [guess: string, secret: string, pattern: string][] = [
  ["eerie", "geese", "YGRRG"],
  ["geese", "eerie", "RGYRG"],
  ["speed", "abide", "RRYRY"],
  ["lllll", "hello", "RRGGR"],
  ["allee", "eagle", "YYRYG"],
  ["sassy", "assay", "YYGRG"],
  ["abbey", "bobby", "RYGRG"],
  ["jjjjj", "jazzy", "GRRRR"],
  ["crane", "nanny", "RRYGR"],
  ["level", "lever", "GGGGR"],
  ["awake", "tatty", "YRRRR"],
  ["drool", "macro", "RYYRR"],
  ["harem", "mania", "RGRRY"],
  ["annoy", "toddy", "RRRYG"],
  ["pecan", "dopey", "YYRRR"],
  ["showy", "fully", "RRRRG"],
  ["croup", "diode", "RRGRR"],
  ["lithe", "wrote", "RRYRG"],
  ["wince", "octet", "RRRYY"],
  ["belle", "rusty", "RRRRR"],
];

describe("getPattern", () => {
  it.each(PYTHON_PATTERNS)("%s vs %s = %s, like the Python", (guess, secret, pattern) => {
    expect(toRyg(getPattern(guess, secret))).toBe(pattern);
  });

  it("is SOLVED when the guess is the secret", () => {
    expect(getPattern("crane", "crane")).toBe(SOLVED);
  });

  it("round-trips through encode/decode", () => {
    for (let code = 0; code < 243; code++) expect(encode(decode(code))).toBe(code);
  });
});

describe("the solver", () => {
  it("has 2,315 unique lowercase five-letter words", () => {
    expect(WORDS).toHaveLength(2315);
    expect(new Set(WORDS).size).toBe(2315);
    expect(WORDS.every((w) => /^[a-z]{5}$/.test(w))).toBe(true);
  });

  it("still matches the precomputed opening picks (recompute them if WORDS changes)", () => {
    expect(rankGuesses(WORDS)).toEqual(OPENING_PICKS);
  });

  it("narrows RAISE YRRRY then DETER RRRGG like the Python (102 → 26, CLOWN first)", () => {
    const afterRaise = filterCandidates(WORDS, "raise", fromRyg("YRRRY"));
    expect(afterRaise).toHaveLength(102);
    const afterDeter = filterCandidates(afterRaise, "deter", fromRyg("RRRGG"));
    expect(afterDeter).toHaveLength(26);
    const picks = rankGuesses(afterDeter);
    expect(picks.map((p) => p.word)).toEqual(["clown", "vouch", "pouch", "bowel", "blown"]);
    expect(picks[0]!.bits).toBeCloseTo(3.2389012566026305, 12);
  });

  it("scores one word left as 0 bits, and nothing left as no picks", () => {
    expect(rankGuesses(["crane"])).toEqual([{ word: "crane", bits: 0, possible: true }]);
    expect(rankGuesses([])).toEqual([]);
    expect(entropy("crane", ["crane"])).toBeCloseTo(0);
  });
});
