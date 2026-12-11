import { useEffect, useRef, useState } from "react";
import { apps, type AppId } from "../apps/registry";
import { parseHash } from "./route";
import { useWindows } from "./windowStore";

const APP_IDS: ReadonlySet<string> = new Set(apps.map((a) => a.id));

function toRoute(hash: string): { id: AppId; params: string } | null {
  const r = parseHash(hash, APP_IDS);
  return r && { id: r.id as AppId, params: r.params };
}

/**
 * Share links open the full desktop with that window on top of the README.
 * The hash then follows whichever window is in front.
 */
export function useHashRoute(): void {
  const { open, focused } = useWindows();
  // Read the share link once, before the effect below starts rewriting the hash.
  const [initial] = useState(() => toRoute(window.location.hash));
  // StrictMode runs effects twice in dev; opening twice would put the README back on top.
  const booted = useRef(false);

  useEffect(() => {
    if (!booted.current) {
      booted.current = true;
      open("readme");
      if (initial) open(initial.id, initial.params);
    }
    const onHashChange = () => {
      const route = toRoute(window.location.hash);
      if (route) open(route.id, route.params);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [open, initial]);

  const focusedId = focused?.id;
  const focusedParams = focused?.params;
  useEffect(() => {
    const hash = focusedId ? `#${focusedId}${focusedParams ? `/${focusedParams}` : ""}` : "";
    if (window.location.hash === hash) return;
    history.replaceState(null, "", hash || window.location.pathname + window.location.search);
  }, [focusedId, focusedParams]);
}
