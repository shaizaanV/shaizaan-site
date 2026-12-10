import { useEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { useSound } from "../../os/sound";
import type { AppProps } from "../registry";
import {
  GRAY,
  GREEN,
  OPENING_PICKS,
  SOLVED,
  YELLOW,
  decode,
  encode,
  entropy,
  filterCandidates,
  getPattern,
  rankGuessesAsync,
  type Mark,
  type PatternCode,
  type Pick,
} from "./solver";
import { WORDS } from "./words";
import "./wordleSolver.css";

// Two modes, one board. Play: guess a hidden word while the solver explains its maths.
// Solve: the original command-line tool. Enter a guess and the colours a real game gave you.

type Mode = "play" | "solve";

interface Row {
  guess: string;
  pattern: PatternCode;
}

const MAX_ROWS = 6;
const ALL_GRAY: Mark[] = [GRAY, GRAY, GRAY, GRAY, GRAY];
const MARK_NAMES = ["gray", "yellow", "green"] as const;
const NEXT_MARK: Record<Mark, Mark> = { [GRAY]: YELLOW, [YELLOW]: GREEN, [GREEN]: GRAY };
const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

const bits = (b: number) => b.toFixed(2);
const count = (n: number) => n.toLocaleString("en-US");
const words = (n: number) => `${count(n)} ${n === 1 ? "word" : "words"}`;
const upper = (w: string) => w.toUpperCase();
const historyKey = (rows: readonly Row[]) => rows.map((r) => `${r.guess}${r.pattern}`).join(",");

function randomWord(not?: string): string {
  for (;;) {
    const w = WORDS[Math.floor(Math.random() * WORDS.length)]!;
    if (w !== not) return w;
  }
}

/** The solver's picks for each point in a game, cached by the guesses that led there. */
function usePicks(key: string, candidates: readonly string[]) {
  const cache = useRef(new Map<string, readonly Pick[]>([["", OPENING_PICKS]]));
  const [, rerender] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (cache.current.has(key)) return;
    const controller = new AbortController();
    void rankGuessesAsync(candidates, controller.signal).then((picks) => {
      if (!picks) return;
      cache.current.set(key, picks);
      rerender();
    });
    return () => controller.abort();
  }, [key, candidates]);

  return {
    current: cache.current.get(key) ?? null,
    at: (k: string) => cache.current.get(k) ?? null,
  };
}

export function WordleSolver({ params, setParams }: AppProps) {
  const mode: Mode = params === "solve" ? "solve" : "play";
  const { sfx } = useSound();
  const [rowsByMode, setRowsByMode] = useState<Record<Mode, Row[]>>({ play: [], solve: [] });
  const [draft, setDraft] = useState("");
  const [marks, setMarks] = useState<Mark[]>(ALL_GRAY);
  const [secret, setSecret] = useState(() => randomWord());
  const [showPicks, setShowPicks] = useState(false);
  const [auto, setAuto] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const rows = rowsByMode[mode];
  const setRows = (next: Row[]) => setRowsByMode((all) => ({ ...all, [mode]: next }));

  // steps[i] = the words still possible before guess i; steps[rows.length] = right now.
  const steps = useMemo(() => {
    const out: (readonly string[])[] = [WORDS];
    for (const r of rows) out.push(filterCandidates(out[out.length - 1]!, r.guess, r.pattern));
    return out;
  }, [rows]);
  const candidates = steps[rows.length]!;
  const picks = usePicks(historyKey(rows), candidates);

  const last = rows[rows.length - 1];
  const solved = last?.pattern === SOLVED;
  const contradiction = mode === "solve" && candidates.length === 0;
  const over = solved || contradiction || rows.length >= MAX_ROWS;
  const top = picks.current?.[0]?.word;

  // A new mode (from the buttons or the URL) starts with an empty row.
  useEffect(() => {
    setDraft("");
    setMarks(ALL_GRAY);
    setAuto(false);
    setNotice(null);
  }, [mode]);

  const type = (letter: string) => {
    if (over) return;
    setAuto(false);
    setNotice(null);
    if (draft.length < 5) setDraft(draft + letter);
  };

  const backspace = () => {
    if (over || !draft) return;
    setAuto(false);
    setNotice(null);
    setDraft(draft.slice(0, -1));
    setMarks(marks.map((m, i) => (i >= draft.length - 1 ? GRAY : m)));
  };

  const submit = (guess = draft) => {
    if (over) return;
    if (guess.length < 5) {
      setNotice("Not enough letters: a guess is five.");
      return;
    }
    const pattern = mode === "play" ? getPattern(guess, secret) : encode(marks);
    const next = [...rows, { guess, pattern }];
    setRows(next);
    setDraft("");
    setMarks(ALL_GRAY);
    setNotice(null);
    if (pattern === SOLVED) sfx("win");
    else if (mode === "play" && next.length >= MAX_ROWS) sfx("lose");
    else sfx("select");
  };

  const choosePick = (word: string) => {
    if (over) return;
    setAuto(false);
    setNotice(null);
    setDraft(word);
    setMarks(ALL_GRAY);
  };

  const undo = () => {
    if (!last) return;
    setRows(rows.slice(0, -1));
    setDraft(last.guess);
    setMarks(decode(last.pattern));
    setNotice(null);
  };

  const restart = () => {
    setRows([]);
    setDraft("");
    setMarks(ALL_GRAY);
    setAuto(false);
    setNotice(null);
    if (mode === "play") setSecret(randomWord(secret));
  };

  // The physical keyboard works anywhere in this window, even after clicking its title bar.
  const actions = useRef({ type, backspace, submit });
  actions.current = { type, backspace, submit };
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.focus({ preventScroll: true });
    const scope = root.closest<HTMLElement>(".win") ?? root;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || scope.classList.contains("is-moving")) return;
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [role=menu]")) return;
      const { type, backspace, submit } = actions.current;
      if (e.key === "Enter" && !target.closest("button")) submit();
      else if (e.key === "Backspace") backspace();
      else if (/^[a-z]$/i.test(e.key)) type(e.key.toLowerCase());
      else return;
      e.preventDefault();
    };
    scope.addEventListener("keydown", onKeyDown);
    return () => scope.removeEventListener("keydown", onKeyDown);
  }, []);

  // After a mouse click on a button, hand focus back so Enter submits instead of re-pressing it.
  const onClick = (e: MouseEvent) => {
    if (e.detail > 0 && (e.target as HTMLElement).closest("button")) rootRef.current?.focus({ preventScroll: true });
  };

  // "Watch it solve": types the top pick a letter at a time, then submits it.
  useEffect(() => {
    if (!auto) return;
    if (over || mode !== "play") {
      setAuto(false);
      return;
    }
    if (!top) return; // still scoring
    const typing = top.startsWith(draft) && draft.length < 5;
    const id = window.setTimeout(
      () => {
        if (draft === top) actions.current.submit(top);
        else setDraft(typing ? top.slice(0, draft.length + 1) : "");
      },
      draft === top ? 500 : typing ? 90 : 0
    );
    return () => window.clearTimeout(id);
  }, [auto, over, mode, top, draft]);

  const keyMarks = useMemo(() => {
    const best = new Map<string, Mark>();
    for (const r of rows) {
      decode(r.pattern).forEach((m, i) => {
        const ch = r.guess[i]!;
        if ((best.get(ch) ?? -1) < m) best.set(ch, m);
      });
    }
    return best;
  }, [rows]);

  // What the last guess was worth, in bits: expected (entropy) vs what the colours actually gave.
  let lastNote: string | null = null;
  if (last) {
    const before = steps[rows.length - 1]!;
    const expected = entropy(last.guess, before);
    const best = picks.at(historyKey(rows.slice(0, -1)))?.[0]?.bits;
    const G = upper(last.guess);
    lastNote =
      best !== undefined && expected >= best - 1e-9
        ? `${G} was the solver's top pick, worth ${bits(expected)} bits on average.`
        : best !== undefined
          ? `${G} was worth ${bits(expected)} bits on average. The top pick was worth ${bits(best)}.`
          : `${G} was worth ${bits(expected)} bits on average.`;
    lastNote +=
      candidates.length > 0
        ? ` Its colors gave ${bits(Math.log2(before.length / candidates.length))} bits: ${count(before.length)} → ${words(candidates.length)}.`
        : " No word in the list fits those colors.";
  }

  let status: string;
  if (notice) status = notice;
  else if (mode === "play") {
    if (solved) status = `Solved in ${rows.length} ${rows.length === 1 ? "guess" : "guesses"}!`;
    else if (over) status = `Out of guesses. The word was ${upper(secret)}.`;
    else if (rows.length === 0) status = "Find the hidden five-letter word in six guesses. Just start typing.";
    else status = `${upper(last!.guess)}: ${words(candidates.length)} left.`;
  } else {
    if (solved) status = `Solved! The word is ${upper(last!.guess)}.`;
    else if (contradiction) status = "No words match those clues. Check your colors, then undo.";
    else if (candidates.length === 1) status = `Only 1 word remains! The answer is ${upper(candidates[0]!)}.`;
    else if (over) status = `Out of rows. ${words(candidates.length)} still fit.`;
    else if (draft.length === 5) status = "Click each tile until it matches the colors you got, then press Enter.";
    else if (last) status = `${upper(last.guess)}: ${words(candidates.length)} left. Type your next guess, or pick one.`;
    else status = "Type the guess you played (or pick one), set its colors, and press Enter.";
  }

  const picksVisible = mode === "solve" || showPicks;

  return (
    <div className="wsolver" ref={rootRef} tabIndex={-1} data-typing onClick={onClick}>
      <div className="wsolver__grid">
        <div className="wsolver__bar">
          <div className="wsolver__modes" role="group" aria-label="Mode">
            <button type="button" className="bevel" aria-pressed={mode === "play"} onClick={() => setParams("")}>
              Play
            </button>
            <button type="button" className="bevel" aria-pressed={mode === "solve"} onClick={() => setParams("solve")}>
              Solve a real game
            </button>
          </div>
          <div className="wsolver__actions">
            {mode === "play" ? (
              <>
                <button type="button" className="bevel" onClick={restart}>
                  New word
                </button>
                {!over && (
                  <button type="button" className="bevel primary" aria-pressed={auto} onClick={() => setAuto(!auto)}>
                    {auto ? "Stop" : "Watch it solve"}
                  </button>
                )}
              </>
            ) : (
              <>
                <button type="button" className="bevel" disabled={!last} onClick={undo}>
                  Undo
                </button>
                <button type="button" className="bevel" disabled={!last && !draft} onClick={restart}>
                  Start over
                </button>
              </>
            )}
          </div>
        </div>

        <ol className="wsolver__board" aria-label="Guesses">
          {Array.from({ length: MAX_ROWS }, (_, r) => {
            const row = rows[r];
            const current = r === rows.length && !over;
            const letters = row ? row.guess : current ? draft : "";
            const rowMarks = row ? decode(row.pattern) : current && mode === "solve" ? marks : null;
            const left = row ? steps[r + 1]!.length : null;
            return (
              <li key={r} className={`wsolver__row${row ? " is-done" : ""}`} aria-hidden={!row && !current}>
                {row && (
                  <span className="sr-only">
                    Guess {r + 1}: {upper(row.guess)}.{" "}
                    {rowMarks!.map((m, i) => `${upper(row.guess[i]!)} ${MARK_NAMES[m]}`).join(", ")}. {words(left!)} left.
                  </span>
                )}
                {current && <span className="sr-only">Guess {r + 1}: {draft ? upper(draft) : "empty"}.</span>}
                {Array.from({ length: 5 }, (_, i) => {
                  const ch = letters[i] ?? "";
                  const mark = rowMarks && ch ? rowMarks[i] : undefined;
                  const style = { "--i": i } as CSSProperties;
                  const className = `wsolver__tile${ch ? " is-filled" : ""}`;
                  return current && mode === "solve" && ch ? (
                    <button
                      key={i}
                      type="button"
                      className={className}
                      data-mark={mark}
                      style={style}
                      aria-label={`Letter ${i + 1}, ${upper(ch)}: ${MARK_NAMES[mark!]}. Press to change.`}
                      onClick={() => setMarks(marks.map((m, j) => (j === i ? NEXT_MARK[m] : m)))}
                    >
                      {ch}
                    </button>
                  ) : (
                    <span key={i} className={className} data-mark={mark} style={style} aria-hidden="true">
                      {ch}
                    </span>
                  );
                })}
                <span className="wsolver__left" aria-hidden="true">
                  {left === null ? "" : `${count(left)} left`}
                </span>
              </li>
            );
          })}
        </ol>

        <section className="wsolver__notes bevel-in" aria-label="Solver">
          <p className="wsolver__count">
            <strong>{words(candidates.length)}</strong> possible
            <span className="muted">
              {" "}
              = {bits(candidates.length > 0 ? Math.log2(candidates.length) : 0)} bits of uncertainty
            </span>
          </p>

          {lastNote && <p className="wsolver__last">{lastNote}</p>}

          {mode === "play" && !over && (
            <button type="button" className="bevel" aria-expanded={showPicks} onClick={() => setShowPicks(!showPicks)}>
              {showPicks ? "Hide the solver's picks" : "Show the solver's picks"}
            </button>
          )}

          {picksVisible && !solved && !(mode === "play" && over) && (
            <div className="wsolver__picks">
              <h3>{candidates.length <= 1 ? "Solver says" : "Best next guesses"}</h3>
              {candidates.length === 0 ? (
                <p className="muted">Nothing fits. One of the colors is probably off.</p>
              ) : !picks.current ? (
                <p className="muted">Scoring {count(WORDS.length)} words…</p>
              ) : (
                <ol>
                  {picks.current.map((p) => (
                    <li key={p.word}>
                      <button type="button" disabled={over} onClick={() => choosePick(p.word)}>
                        <span className="wsolver__pickword">{p.word}</span>
                        <span className="wsolver__pickbits">{bits(p.bits)} bits</span>
                        {p.possible && <span className="wsolver__tag">could be it</span>}
                      </button>
                    </li>
                  ))}
                </ol>
              )}
              {candidates.length > 1 && candidates.length <= 10 && (
                <p className="wsolver__could muted">Could be: {candidates.map(upper).join(", ")}</p>
              )}
            </div>
          )}
        </section>

        <p className={`wsolver__status${over ? " is-over" : ""}${solved ? " is-won" : ""}`} role="status">
          {status}
        </p>

        <div className="wsolver__keys" aria-label="Keyboard" role="group">
          {KEY_ROWS.map((keys, r) => (
            <div key={keys} className="wsolver__keyrow">
              {r === 2 && (
                <button type="button" className="bevel wsolver__key wsolver__key--wide" onClick={() => submit()}>
                  Enter
                </button>
              )}
              {[...keys].map((k) => {
                const m = keyMarks.get(k);
                return (
                  <button
                    key={k}
                    type="button"
                    className="bevel wsolver__key"
                    data-mark={m}
                    aria-label={m === undefined ? upper(k) : `${upper(k)}, ${MARK_NAMES[m]}`}
                    onClick={() => type(k)}
                  >
                    {k}
                  </button>
                );
              })}
              {r === 2 && (
                <button type="button" className="bevel wsolver__key wsolver__key--wide" aria-label="Delete letter" onClick={backspace}>
                  Del
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
