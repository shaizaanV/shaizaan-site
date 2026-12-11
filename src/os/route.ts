export interface Route {
  id: string;
  params: string;
}

/**
 * "#projects/plant-o-matic" -> { id: "projects", params: "plant-o-matic" }.
 * Unknown apps open the Sad Floppy ("notfound") with what was asked for. `known` must be a Set,
 * not an object: `"constructor" in {}` is true, and that once crashed the whole site.
 */
export function parseHash(hash: string, known: ReadonlySet<string>): Route | null {
  const encoded = hash.replace(/^#/, "");
  if (!encoded) return null;
  let raw: string;
  try {
    raw = decodeURIComponent(encoded);
  } catch {
    return { id: "notfound", params: encoded }; // malformed, e.g. a stray "%"
  }
  const [id = "", ...rest] = raw.split("/");
  if (!known.has(id)) return { id: "notfound", params: raw };
  return { id, params: rest.join("/") };
}
