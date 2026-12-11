import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { PixelIcon } from "../../os/PixelIcon";
import { useSound } from "../../os/sound";
import type { AppProps } from "../registry";
import {
  LEVELS,
  START,
  accuracy,
  chickenDone,
  chickenFinishMs,
  press,
  typable,
  wordsPerMinute,
  type Level,
  type Progress,
} from "./logic";
import { LANGUAGES, type LanguageId } from "./snippets";
import "./peckRace.css";

type Phase = "ready" | "countdown" | "racing" | "done";

const COUNT_MS = 600;
const bestKey = (lang: LanguageId, level: Level) => `peckrace.best.${lang}.${level.id}`;

function readBest(lang: LanguageId, level: Level): number | null {
  try {
    const v = Number(localStorage.getItem(bestKey(lang, level)));
    return v > 0 ? v : null;
  } catch {
    return null;
  }
}

const secs = (ms: number) => (ms / 1000).toFixed(1);

/** A typing race against the Desk Chicken, on classic little programs. */
export function PeckRace(_props: AppProps) {
  const { sfx } = useSound();
  const [lang, setLang] = useState<LanguageId>("python");
  const [level, setLevel] = useState<Level>(LEVELS[0]!);
  const [pick, setPick] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [count, setCount] = useState(3);
  const [progress, setProgress] = useState<Progress>(START);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [youDoneMs, setYouDoneMs] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [focused, setFocused] = useState(false);
  const [best, setBest] = useState<number | null>(() => readBest("python", LEVELS[0]!));
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const wasAhead = useRef(true);

  const language = LANGUAGES.find((l) => l.id === lang)!;
  const snippet = language.snippets[pick % language.snippets.length]!;
  const keys = useMemo(() => typable(snippet.code), [snippet.code]);
  const total = keys.length;

  const elapsed = phase === "racing" || phase === "done" ? now - startedAt : 0;
  const chicken = phase === "racing" || phase === "done" ? chickenDone(total, level.wpm, elapsed) : 0;
  const chickenMs = chickenFinishMs(total, level.wpm);
  const youMs = youDoneMs;
  const won = youMs !== null && youMs < chickenMs;

  const reset = (nextLang = lang, nextLevel = level, nextPick = pick) => {
    setLang(nextLang);
    setLevel(nextLevel);
    setPick(nextPick);
    setPhase("ready");
    setProgress(START);
    setYouDoneMs(null);
    setBest(readBest(nextLang, nextLevel));
    wasAhead.current = true;
    inputRef.current?.focus();
  };

  const begin = () => {
    if (phase !== "ready") return;
    setCount(3);
    setPhase("countdown");
    inputRef.current?.focus();
  };

  // 3, 2, 1, peck!
  useEffect(() => {
    if (phase !== "countdown") return;
    const id = window.setTimeout(() => {
      if (count > 1) setCount(count - 1);
      else {
        const t = performance.now();
        setStartedAt(t);
        setNow(t);
        setPhase("racing");
      }
    }, COUNT_MS);
    return () => window.clearTimeout(id);
  }, [phase, count]);

  // The race clock moves the chicken; it stops once you're done.
  useEffect(() => {
    if (phase !== "racing") return;
    const id = window.setInterval(() => setNow(performance.now()), 50);
    return () => window.clearInterval(id);
  }, [phase]);

  // A cluck when the chicken overtakes you.
  useEffect(() => {
    if (phase !== "racing") return;
    const ahead = progress.done >= chicken;
    if (wasAhead.current && !ahead) sfx("cluck");
    wasAhead.current = ahead;
  }, [phase, progress.done, chicken, sfx]);

  const finish = (doneAt: number) => {
    const ms = doneAt - startedAt;
    setNow(doneAt);
    setYouDoneMs(ms);
    setPhase("done");
    sfx(ms < chickenMs ? "win" : "lose");
    const wpm = wordsPerMinute(total, ms);
    if (best === null || wpm > best) {
      setBest(wpm);
      try {
        localStorage.setItem(bestKey(lang, level), String(wpm));
      } catch {
        // Not remembered; that's fine.
      }
    }
  };

  const onChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const typed = e.target.value;
    e.target.value = "";
    if (phase === "ready") return begin();
    if (phase !== "racing") return;
    let p = progress;
    for (const ch of typed) p = press(snippet.code, keys, p, ch);
    if (p.mistakes > progress.mistakes) {
      setFlash(true);
      window.setTimeout(() => setFlash(false), 120);
    }
    setProgress(p);
    if (p.done >= total) finish(performance.now());
  };

  const pos = progress.done < total ? keys[progress.done]! : snippet.code.length;
  const chickenPos = chicken < total ? keys[chicken]! : snippet.code.length;
  const done = phase === "done";

  let status: string;
  if (phase === "ready")
    status = focused ? "Start typing (or press Start) to begin." : "Click the code, then start typing.";
  else if (phase === "countdown") status = `${count}…`;
  else if (phase === "racing")
    status = chicken >= total ? "The chicken's done! Keep pecking to finish." : progress.done === 0 ? "Peck!" : "";
  else if (won) status = `You beat the chicken by ${secs(chickenMs - youMs!)} s!`;
  else status = `The chicken won by ${secs(youMs! - chickenMs)} s. Bawk.`;

  return (
    <div className="peck">
      <div className="peck__bar">
        <label className="peck__lang">
          <span>Language</span>
          <select
            value={lang}
            disabled={phase === "racing" || phase === "countdown"}
            onChange={(e) => reset(e.target.value as LanguageId, level, 0)}
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <div className="peck__levels" role="group" aria-label="Chicken speed">
          {LEVELS.map((l) => (
            <button
              key={l.id}
              type="button"
              className="bevel"
              aria-pressed={l.id === level.id}
              disabled={phase === "racing" || phase === "countdown"}
              onClick={() => reset(lang, l)}
            >
              {l.label} · {l.wpm}
            </button>
          ))}
        </div>
      </div>

      <div className="peck__tracks" aria-hidden="true">
        {[
          { who: "You", icon: "person" as const, at: progress.done },
          { who: "Chicken", icon: "chicken" as const, at: chicken },
        ].map((r) => (
          <div key={r.who} className="peck__track">
            <span className="peck__who">{r.who}</span>
            <span className="peck__lane">
              <span className="peck__runner" style={{ left: `${(r.at / total) * 100}%` }}>
                <PixelIcon name={r.icon} size={24} />
              </span>
            </span>
          </div>
        ))}
      </div>

      <div className={`peck__code${focused ? " is-focused" : ""}`} onClick={() => inputRef.current?.focus()}>
        <p className="peck__title">
          {language.label}: {snippet.title}
        </p>
        <pre aria-label={`Code to type: ${snippet.title}`}>
          <span className="is-done">{snippet.code.slice(0, pos)}</span>
          {pos < snippet.code.length && (
            <span className={`peck__cursor${flash ? " is-wrong" : ""}`}>
              {snippet.code[pos] === "\n" ? "↵\n" : snippet.code[pos]}
            </span>
          )}
          {snippet.code
            .slice(pos + 1)
            .split("")
            .map((ch, i) =>
              pos + 1 + i === chickenPos ? (
                <span key={i} className="peck__chicken">
                  {ch === "\n" ? " \n" : ch}
                </span>
              ) : (
                ch
              )
            )}
        </pre>
        <textarea
          ref={inputRef}
          className="peck__input"
          aria-label="Type the code here"
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value=""
          onChange={onChange}
          onPaste={(e) => e.preventDefault()}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </div>

      <p className={`peck__status${done ? (won ? " is-won" : " is-lost") : ""}`} role="status">
        {status}
      </p>

      {done && (
        <dl className="peck__results">
          <div>
            <dt>Speed</dt>
            <dd>{wordsPerMinute(total, youMs!)} WPM</dd>
          </div>
          <div>
            <dt>Accuracy</dt>
            <dd>{accuracy(progress)}%</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>{secs(youMs!)} s</dd>
          </div>
          <div>
            <dt>Chicken</dt>
            <dd>{secs(chickenMs)} s</dd>
          </div>
        </dl>
      )}

      <div className="peck__actions">
        {phase === "ready" ? (
          <button type="button" className="bevel primary" onClick={begin}>
            Start
          </button>
        ) : (
          <button type="button" className="bevel primary" onClick={() => reset(lang, level, pick + 1)}>
            {done ? "Next snippet" : "New snippet"}
          </button>
        )}
        {phase !== "ready" && (
          <button type="button" className="bevel" onClick={() => reset()}>
            {done ? "Race this one again" : "Restart"}
          </button>
        )}
        <span className="peck__best muted">
          Best ({language.label}, {level.label}): {best === null ? "none yet" : `${best} WPM`}
        </span>
      </div>
    </div>
  );
}
