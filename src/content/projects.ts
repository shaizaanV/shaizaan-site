// To add a project: copy one of the samples below, fill in every field, and
// delete `draft: true`. Drafts only show up in `npm run dev`, never on the live site.

import type { AppId } from "../apps/registry";

export interface ProjectLinks {
  demo?: string;
  repo?: string;
  video?: string;
}

interface ProjectBase {
  /** URL-safe id, used in share links: shaizaan.com/#projects/<slug> */
  slug: string;
  title: string;
  /** One line that makes someone want to click. */
  hook: string;
  category: "software" | "engineering" | "personal";
  /** What you built, in 1-3 sentences. */
  built: string;
  /** Why you built it. */
  why: string;
  tech: string[];
  /** e.g. "Solo", "Lead programmer on a team of 4" */
  role: string;
  links: ProjectLinks;
  /** A button that opens a playable version in its own window, e.g. { app: "wordle", label: "Play it here" }. */
  launch?: { app: AppId; label: string };
  /** Longer write-up under the facts. A paragraph can be { formula } for an equation. */
  sections?: ProjectSection[];
  draft?: boolean;
}

export interface ProjectSection {
  heading: string;
  paragraphs: (string | { formula: string })[];
}

// An image always needs alt text describing what it shows.
type ProjectImage = { image: string; imageAlt: string } | { image?: undefined; imageAlt?: undefined };

export type Project = ProjectBase & ProjectImage;

const allProjects: Project[] = [
  {
    slug: "wordle-solver",
    title: "Wordle Solver",
    hook: "Picks the best next Wordle guess, and shows its working in bits.",
    category: "software",
    built:
      "A Python program that coaches you through Wordle. You tell it your guess and the colors you got back; it narrows down the 2,315 possible answers and ranks every word by how much information guessing it would give you.",
    why: "Everyone has a favorite opening word, but nobody can prove theirs is the best. I wanted an answer backed by math instead of vibes.",
    tech: ["Python", "Information theory", "TypeScript"],
    role: "Solo",
    links: {},
    launch: { app: "wordle", label: "Play it here" },
    sections: [
      {
        heading: "How it uses Shannon entropy",
        paragraphs: [
          "Every guess is really a question. Whatever the hidden word is, the guess gets back one of 243 color patterns (three colors for each of five letters: 3⁵ = 243). So a guess sorts the words that could still be the answer into up to 243 buckets, and the colors tell you which bucket the answer is in.",
          "A good guess spreads the words evenly over lots of buckets, so whichever colors come back, only a few words are left. Shannon entropy measures exactly that:",
          { formula: "H = −Σ p · log₂(p)" },
          "Here p is the share of the remaining words that land in each bucket. The score comes out in bits, and each bit of information halves the number of possible words on average, so higher is better.",
          "For each of the 2,315 words, the solver plays it against every word that's still possible, counts how full each bucket gets, and works out the entropy. It recommends the top scores. On a tie it prefers a word that could still be the answer, because that guess might win outright.",
        ],
      },
      {
        heading: "By the numbers",
        paragraphs: [
          "At the start there are 2,315 possible answers: log₂ 2,315 ≈ 11.18 bits of uncertainty to get rid of. The best opener is RAISE at 5.88 bits, which narrows the list about as much as splitting it into 59 equal groups.",
          "Following its own advice, the solver finds every one of the 2,315 answers, in 3.50 guesses on average. It never needs more than six, and only OFFER and JOKER take all six.",
        ],
      },
      {
        heading: "On this site",
        paragraphs: [
          "The version here is a TypeScript port of the Python that runs in your browser, and it recommends exactly the same words. Play gives you a hidden word with the solver's notes next to the board: how many bits each guess was expected to give, and how many it actually did.",
          "Solve a real game helps one guess at a time: type in the guess you made, click the tiles to match the colors Wordle gave you, and it tells you what to guess next.",
          "Finish a game uses the same R/Y/G codes as the original command-line tool (R = wrong, Y = yellow, G = green). If you're already partway through a game, type in each guess with its code, like CRANE RGYRR, and it picks up from there.",
        ],
      },
    ],
  },
  {
    slug: "plant-o-matic",
    title: "Plant-o-Matic (sample)",
    hook: "A soil sensor that texts me before my basil dies.",
    category: "engineering",
    built: "An ESP32 moisture probe that logs readings and sends an SMS when the soil dries out.",
    why: "Three dead basil plants. I took it personally.",
    tech: ["C++", "ESP32", "Python", "Fusion 360"],
    role: "Solo: wiring, firmware, 3D-printed case",
    links: { repo: "https://github.com/shaizaanv" },
    draft: true,
  },
  {
    slug: "focus-fox",
    title: "Focus Fox (sample)",
    hook: "A study timer that gets visibly disappointed when you open TikTok.",
    category: "software",
    built: "A Pomodoro web app with a pixel fox that reacts to how long you stay on task.",
    why: "I needed something more persuasive than a plain countdown.",
    tech: ["TypeScript", "React"],
    role: "Solo",
    links: { demo: "https://shaizaan.com" },
    draft: true,
  },
];

export const projects: Project[] = allProjects.filter((p) => import.meta.env.DEV || !p.draft);
