import { useCallback, useEffect, useRef, useState } from "react";
import { apps, appsById, type AppId } from "../apps/registry";
import { parseHash } from "./route";
import { useWindows } from "./windowStore";

const APP_IDS: ReadonlySet<string> = new Set(apps.map((a) => a.id));
const SITE_TITLE = "Shaizaan Valiyani";

function toRoute(hash: string): { id: AppId; params: string } | null {
  const r = parseHash(hash, APP_IDS);
  return r && { id: r.id as AppId, params: r.params };
}

const hashOf = (id: AppId, params: string) => `#${id}${params ? `/${params}` : ""}`;

/**
 * The URL hash follows the front window, and the Back button closes windows:
 * - share links (#projects/wordle-solver) open that window on top of the README;
 * - opening a window adds a history entry, so Back closes it (one window per Back);
 * - plain #links and typed URLs still just open what they point at;
 * - closing a window yourself drops its entry again, so Back never needs extra presses;
 * - Back from the first entry leaves the site, as usual.
 */
export function useHashRoute(): void {
  const { windows, focused, open, close } = useWindows();
  // Read the share link once, before the effects below start rewriting the hash.
  const [initial] = useState(() => toRoute(window.location.hash));
  // StrictMode runs effects twice in dev; opening twice would put the README back on top.
  const booted = useRef(false);
  /** Windows that have their own history entry, oldest first. */
  const stack = useRef<AppId[]>([]);
  const known = useRef(new Set<AppId>());
  const fromUrl = useRef(false); // the next open came from the URL: it already has an entry
  const closingByBack = useRef(new Set<AppId>());
  const traversedAt = useRef(0);
  const frontHash = useRef("");

  const openFromUrl = useCallback(
    (id: AppId, params: string) => {
      fromUrl.current = true;
      open(id, params);
    },
    [open]
  );

  useEffect(() => {
    if (!booted.current) {
      booted.current = true;
      // Every entry we manage records how many windows had their own entry at that point.
      history.replaceState({ depth: 0 }, "");
      openFromUrl("readme", "");
      if (initial) openFromUrl(initial.id, initial.params);
    }
    const onHashChange = () => {
      // A Back/Forward step also fires hashchange; only links and typed URLs should open things.
      if (Date.now() - traversedAt.current < 500) return;
      const route = toRoute(window.location.hash);
      if (route) openFromUrl(route.id, route.params);
    };
    const onPopState = (e: PopStateEvent) => {
      const depth = (e.state as { depth?: unknown } | null)?.depth;
      // No depth: a fresh #link or typed URL, not Back. hashchange opens it.
      if (typeof depth !== "number") return;
      traversedAt.current = Date.now();
      // Back past entries of ours: close those windows, newest first. (Equal depth is our own
      // clean-up after a window was closed by hand; Forward can't bring a window back.)
      while (stack.current.length > depth) {
        const id = stack.current.pop()!;
        closingByBack.current.add(id);
        close(id);
      }
      // Wherever history landed, the URL shows the window that's actually in front.
      history.replaceState(e.state, "", frontHash.current || location.pathname + location.search);
    };
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("popstate", onPopState);
    };
  }, [openFromUrl, close, initial]);

  // Opened windows get a history entry; windows closed by hand give theirs back.
  useEffect(() => {
    const ids = new Set(windows.filter((w) => w.leaving !== "close").map((w) => w.id));
    for (const w of windows) {
      if (known.current.has(w.id) || !ids.has(w.id)) continue;
      if (!fromUrl.current) {
        stack.current.push(w.id);
        history.pushState({ depth: stack.current.length }, "", hashOf(w.id, w.params));
      }
    }
    const closedByHand = new Set<AppId>();
    for (const id of known.current) {
      if (ids.has(id)) continue;
      if (!closingByBack.current.delete(id)) closedByHand.add(id);
    }
    // Entries on top of history for windows closed by hand go away (Restart can close several at
    // once, hence one history.go). Ones buried under still-open windows can't be removed; skip them.
    let drop = 0;
    while (stack.current.length && closedByHand.has(stack.current[stack.current.length - 1]!)) {
      stack.current.pop();
      drop++;
    }
    stack.current = stack.current.filter((id) => !closedByHand.has(id));
    if (drop > 0) history.go(-drop);
    fromUrl.current = false;
    known.current = ids;
  }, [windows]);

  const focusedId = focused?.id;
  const focusedParams = focused?.params;
  useEffect(() => {
    const hash = focusedId ? hashOf(focusedId, focusedParams ?? "") : "";
    frontHash.current = hash;
    document.title = focusedId && focusedId !== "readme" ? `${appsById[focusedId].title} · ${SITE_TITLE}` : SITE_TITLE;
    if (window.location.hash === hash) return;
    history.replaceState(history.state, "", hash || window.location.pathname + window.location.search);
  }, [focusedId, focusedParams]);
}
