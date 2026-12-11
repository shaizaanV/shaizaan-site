import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { setVolume } from "./audio";
import { setPixelCursor } from "./cursor";
import { useMediaQuery } from "./hooks";

// Visitor settings (the Settings app), saved in localStorage. index.html applies the theme,
// animation and text attributes before first paint, so keep the field names in sync with it.

export type ThemeId = "matcha" | "midnight" | "sakura" | "terminal" | "classic";

export const THEMES: { id: ThemeId; label: string; blurb: string }[] = [
  { id: "matcha", label: "Matcha", blurb: "The original: green tea and strawberry." },
  { id: "midnight", label: "Midnight", blurb: "Dark mode. Navy, neon and stars." },
  { id: "sakura", label: "Sakura", blurb: "Cherry-blossom pink with mint." },
  { id: "terminal", label: "Terminal green", blurb: "Phosphor green on black." },
  { id: "classic", label: "Classic gray", blurb: "Gray bevels and blue title bars." },
];

export interface Settings {
  theme: ThemeId;
  /** "auto" follows the theme. */
  wallpaper: "auto" | ThemeId;
  /** 0-100. Whether sound is on isn't saved: browsers only allow audio after a click. */
  volume: number;
  motion: boolean;
  chicken: boolean;
  pixelCursor: boolean;
  readableText: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "matcha",
  wallpaper: "auto",
  volume: 50,
  motion: true,
  chicken: true,
  pixelCursor: true,
  readableText: false,
};

const KEY = "shaizaan.settings";
const isTheme = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v);

/** Anything missing or malformed falls back to the default for that field. */
export function sanitizeSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const bool = (k: keyof Settings) =>
    typeof r[k] === "boolean" ? (r[k] as boolean) : (DEFAULT_SETTINGS[k] as boolean);
  const volume = typeof r.volume === "number" && Number.isFinite(r.volume) ? Math.min(100, Math.max(0, r.volume)) : 50;
  return {
    theme: isTheme(r.theme) ? r.theme : DEFAULT_SETTINGS.theme,
    wallpaper: r.wallpaper === "auto" || isTheme(r.wallpaper) ? r.wallpaper : DEFAULT_SETTINGS.wallpaper,
    volume,
    motion: bool("motion"),
    chicken: bool("chicken"),
    pixelCursor: bool("pixelCursor"),
    readableText: bool("readableText"),
  };
}

export function loadSettings(): Settings {
  try {
    return sanitizeSettings(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function applySettings(s: Settings): void {
  const root = document.documentElement;
  root.dataset.theme = s.theme;
  if (s.motion) delete root.dataset.motion;
  else root.dataset.motion = "off";
  if (s.readableText) root.dataset.text = "readable";
  else delete root.dataset.text;
  // The browser's own UI (address bar on phones) follows the title bar colour.
  const title = getComputedStyle(root).getPropertyValue("--title").trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", title);
  setPixelCursor(s.pixelCursor);
  setVolume(s.volume / 100);
}

interface SettingsApi {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
}

const SettingsContext = createContext<SettingsApi | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(loadSettings);

  useLayoutEffect(() => {
    applySettings(settings);
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      // Private mode etc.: settings last until the tab closes.
    }
  }, [settings]);

  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  const api = useMemo(() => ({ settings, update }), [settings, update]);
  return <SettingsContext.Provider value={api}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsApi {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside <SettingsProvider>");
  return ctx;
}

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** True when the device asks for reduced motion or Settings has animations off. */
export function useReducedMotion(): boolean {
  const media = useMediaQuery(REDUCED_MOTION);
  const { settings } = useSettings();
  return media || !settings.motion;
}
