import { describe, expect, it } from "vitest";
import { monthGrid } from "./TrayClock";

describe("monthGrid", () => {
  it("lays out December 2026 (starts on a Tuesday, 31 days)", () => {
    const weeks = monthGrid(2026, 11);
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([null, null, 1, 2, 3, 4, 5]);
    expect(weeks[4]).toEqual([27, 28, 29, 30, 31, null, null]);
  });

  it("handles February in a leap year", () => {
    const days = monthGrid(2028, 1)
      .flat()
      .filter((d) => d !== null);
    expect(days).toHaveLength(29);
  });

  it("always gives full weeks", () => {
    for (let m = 0; m < 12; m++) for (const week of monthGrid(2027, m)) expect(week).toHaveLength(7);
  });
});
