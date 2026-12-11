// Pure race rules for Peck Race. Typing stops on a wrong key: the mistake counts, the cursor stays.

export interface Level {
  id: string;
  label: string;
  /** How fast the chicken types. */
  wpm: number;
}

export const LEVELS: Level[] = [
  { id: "chick", label: "Chick", wpm: 25 },
  { id: "hen", label: "Hen", wpm: 40 },
  { id: "rooster", label: "Rooster", wpm: 60 },
];

/** Indices of the characters a racer types: everything except indentation after a newline. */
export function typable(code: string): number[] {
  const out: number[] = [];
  let lineStart = true;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (lineStart && ch === " ") continue;
    lineStart = ch === "\n";
    out.push(i);
  }
  return out;
}

export interface Progress {
  /** How many typable characters are done. */
  done: number;
  mistakes: number;
}

export const START: Progress = { done: 0, mistakes: 0 };

/** One keystroke. Enter arrives as "\n" (or "\r" from some keyboards). */
export function press(code: string, keys: readonly number[], p: Progress, key: string): Progress {
  if (p.done >= keys.length) return p;
  const want = code[keys[p.done]!];
  const got = key === "\r" ? "\n" : key;
  return got === want ? { ...p, done: p.done + 1 } : { ...p, mistakes: p.mistakes + 1 };
}

/** Where a racer typing `wpm` words per minute is after `ms`: characters done, capped at the end. */
export function chickenDone(total: number, wpm: number, ms: number): number {
  return Math.min(total, Math.floor((Math.max(0, ms) / 60000) * wpm * 5));
}

/** Words per minute, where a "word" is 5 characters. */
export function wordsPerMinute(chars: number, ms: number): number {
  return ms > 0 ? Math.round(chars / 5 / (ms / 60000)) : 0;
}

export function accuracy(p: Progress): number {
  const strokes = p.done + p.mistakes;
  return strokes === 0 ? 100 : Math.round((100 * p.done) / strokes);
}

/** When the chicken crosses the line, in ms after the start. */
export function chickenFinishMs(total: number, wpm: number): number {
  return Math.ceil((total / (wpm * 5)) * 60000);
}
