import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, sanitizeSettings } from "./settings";

describe("sanitizeSettings", () => {
  it("fills in defaults for anything missing", () => {
    expect(sanitizeSettings({})).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings("nope")).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps valid values", () => {
    const s = { ...DEFAULT_SETTINGS, theme: "midnight", wallpaper: "sakura", volume: 80, chicken: false };
    expect(sanitizeSettings(s)).toEqual(s);
  });

  it("rejects bad values field by field", () => {
    const s = sanitizeSettings({ theme: "hotdog", wallpaper: 3, volume: 900, motion: "yes", readableText: true });
    expect(s.theme).toBe("matcha");
    expect(s.wallpaper).toBe("auto");
    expect(s.volume).toBe(100);
    expect(s.motion).toBe(true);
    expect(s.readableText).toBe(true);
  });
});
