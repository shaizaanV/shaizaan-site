import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { apps, type AppDef, type AppSection } from "../apps/registry";
import { OS_NAME } from "./brand";
import { PixelIcon } from "./PixelIcon";
import { useWindows } from "./windowStore";

const SECTIONS: { id: AppSection; label: string }[] = [
  { id: "programs", label: "Programs" },
  { id: "games", label: "Games" },
  { id: "system", label: "System" },
];

const listed = apps.filter((a) => a.menu !== false);

function matches(app: AppDef, query: string): boolean {
  const q = query.trim().toLowerCase();
  return [app.label, app.title, app.id].some((s) => s.toLowerCase().includes(q));
}

/**
 * The Start button and its panel: a search box, apps grouped into sections, Restart and Shut down.
 * Arrow keys move through the items, Escape closes and returns to the button.
 */
export function StartMenu({ onRestart, onShutDown }: { onRestart: () => void; onShutDown: () => void }) {
  const wm = useWindows();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const panelId = useId();

  const results = query.trim() ? listed.filter((a) => matches(a, query)) : null;

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const toggle = (next: boolean) => {
    setOpen(next);
    if (!next) setQuery("");
  };

  const run = (action: () => void) => {
    toggle(false);
    action();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...(rootRef.current?.querySelectorAll<HTMLElement>(".start__item") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    const focusAt = (n: number) => items[(n + items.length) % items.length]?.focus();
    if (e.key === "Escape") {
      toggle(false);
      buttonRef.current?.focus();
    } else if (e.key === "ArrowDown") focusAt(i + 1);
    else if (e.key === "ArrowUp") {
      if (i <= 0) searchRef.current?.focus();
      else focusAt(i - 1);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };

  const item = (app: AppDef) => (
    <li key={app.id}>
      <button type="button" className="start__item" onClick={() => run(() => wm.open(app.id))}>
        <PixelIcon name={app.icon} size={20} />
        <span>{app.label}</span>
      </button>
    </li>
  );

  return (
    <div
      className="start"
      ref={rootRef}
      onBlur={(e) => {
        if (open && !rootRef.current?.contains(e.relatedTarget as Node | null)) toggle(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className="bevel taskbar__start"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => toggle(!open)}
      >
        <PixelIcon name="logo" size={18} />
        <span className="taskbar__start-label">{OS_NAME}</span>
      </button>

      {open && (
        <div id={panelId} className="start__panel" role="dialog" aria-label="Start menu" onKeyDown={onKeyDown}>
          <div className="start__banner" aria-hidden="true">
            {OS_NAME}
          </div>
          <div className="start__main">
            <input
              ref={searchRef}
              className="start__search"
              type="search"
              placeholder="Search apps"
              aria-label="Search apps"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && results?.[0]) run(() => wm.open(results[0]!.id));
              }}
            />
            {results ? (
              <>
                <p className="sr-only" role="status">
                  {results.length === 1 ? "1 app" : `${results.length} apps`} found
                </p>
                {results.length ? (
                  <ul className="start__list">{results.map(item)}</ul>
                ) : (
                  <p className="start__empty">No apps match “{query.trim()}”.</p>
                )}
              </>
            ) : (
              SECTIONS.map((s) => (
                <section key={s.id} className="start__section" aria-label={s.label}>
                  <h3 aria-hidden="true">{s.label}</h3>
                  <ul className="start__list">{listed.filter((a) => a.section === s.id).map(item)}</ul>
                </section>
              ))
            )}
            <ul className="start__list start__power">
              <li>
                <button type="button" className="start__item" onClick={() => run(onRestart)}>
                  <PixelIcon name="logo" size={20} />
                  <span>Restart</span>
                </button>
              </li>
              <li>
                <button type="button" className="start__item" onClick={() => run(onShutDown)}>
                  <PixelIcon name="floppy" size={20} />
                  <span>Shut down…</span>
                </button>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
