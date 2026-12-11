import { useId } from "react";
import { setVolume } from "../../os/audio";
import { useMediaQuery } from "../../os/hooks";
import { REDUCED_MOTION, THEMES, useSettings } from "../../os/settings";
import { useSound } from "../../os/sound";
import { Wallpaper, WALLPAPERS } from "../../os/wallpapers";
import type { AppProps } from "../registry";
import "./settings.css";

/** A tiny desktop in the theme's own colours: each preview sets data-theme on itself. */
function ThemePreview({ theme }: { theme: string }) {
  return (
    <span className="theme-preview" data-theme={theme} aria-hidden="true">
      <span className="theme-preview__win">
        <span className="theme-preview__bar" />
        <span className="theme-preview__body">
          <i />
          <i />
          <b />
        </span>
      </span>
    </span>
  );
}

export function SettingsApp(_props: AppProps) {
  const { settings, update } = useSettings();
  const sound = useSound();
  const deviceReduced = useMediaQuery(REDUCED_MOTION);
  const id = useId();

  return (
    <div className="settings">
      <section className="settings__group" aria-labelledby={`${id}-look`}>
        <h2 id={`${id}-look`}>Appearance</h2>
        <fieldset className="settings__themes">
          <legend>Theme</legend>
          {THEMES.map((t) => (
            <label key={t.id} className="theme-card">
              <input
                className="sr-only"
                type="radio"
                name={`${id}-theme`}
                value={t.id}
                checked={settings.theme === t.id}
                onChange={() => update({ theme: t.id })}
              />
              <ThemePreview theme={t.id} />
              <span className="theme-card__name">{t.label}</span>
              <span className="theme-card__blurb">{t.blurb}</span>
            </label>
          ))}
        </fieldset>
        <fieldset className="settings__themes">
          <legend>Wallpaper</legend>
          {[{ id: "auto" as const, label: "Match the theme" }, ...WALLPAPERS].map((w) => (
            <label key={w.id} className="theme-card">
              <input
                className="sr-only"
                type="radio"
                name={`${id}-wallpaper`}
                value={w.id}
                checked={settings.wallpaper === w.id}
                onChange={() => update({ wallpaper: w.id })}
              />
              <span className="wall-thumb" aria-hidden="true">
                <Wallpaper id={w.id === "auto" ? settings.theme : w.id} />
              </span>
              <span className="theme-card__name">{w.label}</span>
            </label>
          ))}
        </fieldset>
      </section>

      <section className="settings__group" aria-labelledby={`${id}-sound`}>
        <h2 id={`${id}-sound`}>Sound</h2>
        <label className="settings__check">
          <input type="checkbox" checked={sound.on} onChange={sound.toggle} />
          Sound effects and music
        </label>
        <label className="settings__range">
          <span>Volume</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={settings.volume}
            aria-valuetext={`${settings.volume}%`}
            onChange={(e) => {
              const volume = Number(e.target.value);
              update({ volume });
              setVolume(volume / 100);
            }}
          />
          <output>{settings.volume}%</output>
        </label>
      </section>

      <section className="settings__group" aria-labelledby={`${id}-motion`}>
        <h2 id={`${id}-motion`}>Motion</h2>
        <label className="settings__check">
          <input
            type="checkbox"
            checked={settings.motion && !deviceReduced}
            disabled={deviceReduced}
            onChange={(e) => update({ motion: e.target.checked })}
          />
          Animations and effects
        </label>
        {deviceReduced && <p className="muted">Your device asks for reduced motion, so animations stay off.</p>}
      </section>

      <section className="settings__group" aria-labelledby={`${id}-desk`}>
        <h2 id={`${id}-desk`}>Desktop</h2>
        <label className="settings__check">
          <input type="checkbox" checked={settings.chicken} onChange={(e) => update({ chicken: e.target.checked })} />
          Desk Chicken
        </label>
        <label className="settings__check">
          <input
            type="checkbox"
            checked={settings.pixelCursor}
            onChange={(e) => update({ pixelCursor: e.target.checked })}
          />
          Pixel-art cursor
        </label>
      </section>

      <section className="settings__group" aria-labelledby={`${id}-text`}>
        <h2 id={`${id}-text`}>Text</h2>
        <fieldset className="settings__text">
          <legend className="sr-only">Body text style</legend>
          <label className="settings__check">
            <input
              type="radio"
              name={`${id}-text`}
              checked={!settings.readableText}
              onChange={() => update({ readableText: false })}
            />
            Pixel (the full retro look)
          </label>
          <label className="settings__check">
            <input
              type="radio"
              name={`${id}-text`}
              checked={settings.readableText}
              onChange={() => update({ readableText: true })}
            />
            Readable (paragraphs in your system font)
          </label>
        </fieldset>
      </section>
    </div>
  );
}
