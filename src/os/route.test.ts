import { describe, expect, it } from "vitest";
import { parseHash } from "./route";

const known = new Set(["readme", "projects", "wordle", "notfound"]);

describe("parseHash", () => {
  it("splits an app id from its params", () => {
    expect(parseHash("#projects/wordle-solver", known)).toEqual({ id: "projects", params: "wordle-solver" });
    expect(parseHash("#wordle/solve", known)).toEqual({ id: "wordle", params: "solve" });
    expect(parseHash("#readme", known)).toEqual({ id: "readme", params: "" });
  });

  it("returns null for an empty hash", () => {
    expect(parseHash("", known)).toBeNull();
    expect(parseHash("#", known)).toBeNull();
  });

  it("sends unknown apps to the Sad Floppy", () => {
    expect(parseHash("#nope/x", known)).toEqual({ id: "notfound", params: "nope/x" });
  });

  // Regression: `id in appsById` matched these, and the site went blank.
  it.each(["constructor", "toString", "__proto__", "hasOwnProperty", "valueOf"])("treats #%s as unknown", (name) => {
    expect(parseHash(`#${name}`, known)).toEqual({ id: "notfound", params: name });
  });

  it("survives malformed escapes", () => {
    expect(parseHash("#%E0%A4%A", known)).toEqual({ id: "notfound", params: "%E0%A4%A" });
  });
});
