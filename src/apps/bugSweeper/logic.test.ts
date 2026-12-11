import { describe, expect, it } from "vitest";
import { emptyBoard, flagCount, isWon, placeBugs, reveal, toggleFlag, type Board } from "./logic";

const bugs = (b: Board) => b.flat().filter((c) => c.bug).length;

/** A fixed board: one bug in the top-left corner of a 3×3 grid. */
function cornerBug(): Board {
  const b = emptyBoard(3, 3);
  b[0]![0]!.bug = true;
  for (const [r, c] of [
    [0, 1],
    [1, 0],
    [1, 1],
  ] as const)
    b[r]![c]!.near = 1;
  return b;
}

describe("placeBugs", () => {
  it("places exactly the requested bugs, never on or next to the first click", () => {
    for (let seed = 0; seed < 20; seed++) {
      let x = seed + 1;
      const rand = () => ((x = (x * 16807) % 2147483647) - 1) / 2147483646;
      const board = placeBugs(emptyBoard(8, 8), 10, 4, 4, rand);
      expect(bugs(board)).toBe(10);
      for (let r = 3; r <= 5; r++) for (let c = 3; c <= 5; c++) expect(board[r]![c]!.bug).toBe(false);
    }
  });

  it("counts neighbouring bugs", () => {
    const board = placeBugs(emptyBoard(8, 8), 10, 0, 0, Math.random);
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        let n = 0;
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) if ((dr || dc) && board[r + dr]?.[c + dc]?.bug) n++;
        expect(board[r]![c]!.near).toBe(n);
      }
  });
});

describe("moves", () => {
  it("flood-fills from an empty cell and stops at numbers", () => {
    const { board, hit } = reveal(cornerBug(), 2, 2);
    expect(hit).toBeNull();
    expect(board.flat().filter((c) => c.open)).toHaveLength(8);
    expect(board[0]![0]!.open).toBe(false);
    expect(isWon(board)).toBe(true);
  });

  it("reports the bug you hit", () => {
    expect(reveal(cornerBug(), 0, 0).hit).toEqual([0, 0]);
  });

  it("toggles flags without mutating the old board, and flagged cells don't open", () => {
    const before = cornerBug();
    const flagged = toggleFlag(before, 0, 0);
    expect(flagCount(before)).toBe(0);
    expect(flagCount(flagged)).toBe(1);
    expect(reveal(flagged, 0, 0).hit).toBeNull();
  });
});
