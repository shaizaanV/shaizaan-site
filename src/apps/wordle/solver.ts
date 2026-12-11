// TypeScript port of my Python Wordle solver: same feedback rules, same maths, same tie-breaks.
//
// The idea: a guess sorts every word that could still be the answer into buckets, one per colour
// pattern it would get back (3^5 = 243 possible patterns). Shannon entropy
//
//     H = -Σ p · log2(p)        p = share of the remaining words that land in a bucket
//
// scores how evenly the guess spreads them out, in bits. Each bit halves the words left on
// average, so the best guess is the one with the most bits.

import { WORDS } from "./words";

/** Feedback for one letter. Gray is "R" (wrong) in the original Python. */
export type Mark = 0 | 1 | 2;
export const GRAY = 0;
export const YELLOW = 1;
export const GREEN = 2;

/** A whole row of feedback packed into one number 0..242 (letter i is base-3 digit i). */
export type PatternCode = number;
export const SOLVED: PatternCode = 242;
const POW3 = [1, 3, 9, 27, 81];

export interface Pick {
  word: string;
  /** Expected information from guessing this word, in bits. */
  bits: number;
  /** The word could still be the answer. */
  possible: boolean;
}

const toCodes = (word: string) => Uint8Array.from(word, (ch) => ch.charCodeAt(0) - 97);
const WORD_CODES = WORDS.map(toCodes);
const INDEX = new Map(WORDS.map((w, i) => [w, i]));

// Scratch space reused by every call: the solver runs millions of comparisons per guess.
const letterCounts = new Int8Array(26);
const marks = new Uint8Array(5);

/** get_pattern() from the Python: greens first, then yellows only while unmatched copies of the letter remain. */
function patternCode(guess: Uint8Array, secret: Uint8Array): PatternCode {
  for (let i = 0; i < 5; i++) letterCounts[secret[i]!]!++;
  for (let i = 0; i < 5; i++) {
    if (guess[i] === secret[i]) {
      marks[i] = GREEN;
      letterCounts[guess[i]!]!--;
    } else {
      marks[i] = GRAY;
    }
  }
  let code = 0;
  for (let i = 0; i < 5; i++) {
    if (marks[i] === GRAY && letterCounts[guess[i]!]! > 0) {
      marks[i] = YELLOW;
      letterCounts[guess[i]!]!--;
    }
    code += marks[i]! * POW3[i]!;
  }
  for (let i = 0; i < 5; i++) letterCounts[secret[i]!] = 0;
  return code;
}

export function getPattern(guess: string, secret: string): PatternCode {
  return patternCode(toCodes(guess), toCodes(secret));
}

export function encode(row: readonly Mark[]): PatternCode {
  return row.reduce<number>((code, m, i) => code + m * POW3[i]!, 0);
}

export function decode(code: PatternCode): Mark[] {
  return POW3.map((p) => (Math.floor(code / p) % 3) as Mark);
}

const bucketSize = new Int32Array(243);
const bucketsSeen = new Int16Array(243);

/**
 * Shannon entropy of a guess over the remaining candidates. To match the Python bit for bit (and so
 * break ties the same way), buckets are summed in the order they first appear, like a Counter, and
 * with the compensated (Neumaier) summation that Python 3.12+ uses inside sum().
 */
function entropyOf(guess: Uint8Array, candidates: readonly Uint8Array[]): number {
  const total = candidates.length;
  let seen = 0;
  for (const secret of candidates) {
    const code = patternCode(guess, secret);
    if (bucketSize[code]!++ === 0) bucketsSeen[seen++] = code;
  }
  let sum = 0;
  let compensation = 0;
  for (let k = 0; k < seen; k++) {
    const p = bucketSize[bucketsSeen[k]!]! / total;
    const term = p * Math.log2(p);
    const next = sum + term;
    compensation += Math.abs(sum) >= Math.abs(term) ? sum - next + term : term - next + sum;
    sum = next;
    bucketSize[bucketsSeen[k]!] = 0;
  }
  return -(sum + compensation);
}

/** Expected bits from guessing `guess` (any five letters) against these candidates. */
export function entropy(guess: string, candidates: readonly string[]): number {
  if (candidates.length === 0) return 0;
  return entropyOf(
    toCodes(guess),
    candidates.map((w) => WORD_CODES[INDEX.get(w)!]!)
  );
}

/**
 * rank_guesses() from the Python: scores every word in the list (not just the candidates) and
 * returns the best. Ties go to words that could still be the answer, then to list order.
 * A generator that pauses after each word, so the browser version can spread the work over frames.
 */
function* ranking(candidates: readonly string[], topN: number): Generator<void, Pick[]> {
  const total = candidates.length;
  if (total === 0) return [];
  if (total === 1) return [{ word: candidates[0]!, bits: 0, possible: true }];

  const candidateCodes = candidates.map((w) => WORD_CODES[INDEX.get(w)!]!);
  const possible = new Uint8Array(WORDS.length);
  for (const w of candidates) possible[INDEX.get(w)!] = 1;

  const scored: (Pick & { i: number })[] = [];
  for (let i = 0; i < WORDS.length; i++) {
    scored.push({ word: WORDS[i]!, bits: entropyOf(WORD_CODES[i]!, candidateCodes), possible: possible[i] === 1, i });
    yield;
  }
  scored.sort((a, b) => b.bits - a.bits || Number(b.possible) - Number(a.possible) || a.i - b.i);
  return scored.slice(0, topN).map(({ word, bits, possible }) => ({ word, bits, possible }));
}

export function rankGuesses(candidates: readonly string[], topN = 5): Pick[] {
  const steps = ranking(candidates, topN);
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
  }
}

const nextTask = () =>
  new Promise<void>((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => resolve();
    channel.port2.postMessage(null);
  });

/**
 * rankGuesses without freezing the page: works in ~10ms slices. A nonsense guess like JJJJJ rules
 * out almost nothing and leaves ~2,300 words to score, which takes about half a second.
 * Resolves to null if `signal` aborts first.
 */
export async function rankGuessesAsync(
  candidates: readonly string[],
  signal: AbortSignal,
  topN = 5
): Promise<Pick[] | null> {
  const steps = ranking(candidates, topN);
  let sliceStart = performance.now();
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
    if (performance.now() - sliceStart > 10) {
      await nextTask();
      if (signal.aborted) return null;
      sliceStart = performance.now();
    }
  }
}

/**
 * The best openers never change, so they're precomputed instead of making every visitor score
 * 2,315 × 2,315 patterns. This is the Python rank_guesses(WORDS, WORDS) output, which
 * rankGuesses(WORDS) reproduces exactly. If WORDS changes, recompute it.
 */
export const OPENING_PICKS: readonly Pick[] = [
  { word: "raise", bits: 5.877909690821481, possible: true },
  { word: "slate", bits: 5.855775376955966, possible: true },
  { word: "crate", bits: 5.834874004263521, possible: true },
  { word: "irate", bits: 5.831396980440789, possible: true },
  { word: "trace", bits: 5.830548713859443, possible: true },
];

/** The words that would have produced exactly this feedback for this guess. */
export function filterCandidates(candidates: readonly string[], guess: string, pattern: PatternCode): string[] {
  const g = toCodes(guess);
  return candidates.filter((w) => patternCode(g, WORD_CODES[INDEX.get(w)!]!) === pattern);
}
