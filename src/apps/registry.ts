import type { ComponentType } from "react";
import type { IconName } from "../os/icons";
import { BugSweeper } from "./bugSweeper/BugSweeper";
import { About } from "./About";
import { Interests } from "./Interests";
import { Jukebox } from "./Jukebox";
import { Mail } from "./Mail";
import { NotFound } from "./NotFound";
import { OldSite } from "./OldSite";
import { PeckRace } from "./peckRace/PeckRace";
import { Projects } from "./Projects";
import { Readme } from "./Readme";
import { Terminal } from "./Terminal";
import { Trash } from "./Trash";
import { SettingsApp } from "./settings/Settings";
import { Tv } from "./Tv";
import { WordleSolver } from "./wordle/WordleSolver";

export interface AppProps {
  /** Route state from the URL hash, e.g. "plant-o-matic" in #projects/plant-o-matic. */
  params: string;
  open: (id: AppId, params?: string) => void;
  setParams: (params: string) => void;
  /** Closes this app's window. */
  close: () => void;
}

export type AppSection = "programs" | "games" | "system";

export interface AppDef {
  id: AppId;
  /** Desktop icon and Start menu label. */
  label: string;
  /** Window title bar and taskbar label. */
  title: string;
  icon: IconName;
  /** Show an icon on the desktop (otherwise Start menu only). */
  desktop: boolean;
  /** false = hidden app (easter eggs): not in the Start menu either. */
  menu?: boolean;
  /** Where it's listed in the Start menu. */
  section: AppSection;
  /** Default window size in px; capped to the screen. */
  size: { w: number; h: number };
  component: ComponentType<AppProps>;
}

export type AppId =
  | "readme"
  | "projects"
  | "about"
  | "tv"
  | "mail"
  | "interests"
  | "jukebox"
  | "games"
  | "settings"
  | "wordle"
  | "peck"
  | "trash"
  | "terminal"
  | "oldsite"
  | "notfound";

// To add an app: add its id to AppId, then add an entry here. Order = desktop/Start menu order.
export const apps: AppDef[] = [
  {
    id: "readme",
    section: "programs",
    label: "README.txt",
    title: "README.txt",
    icon: "doc",
    desktop: true,
    size: { w: 460, h: 340 },
    component: Readme,
  },
  {
    id: "projects",
    section: "programs",
    label: "Projects",
    title: "Projects",
    icon: "folder",
    desktop: true,
    size: { w: 640, h: 480 },
    component: Projects,
  },
  {
    id: "about",
    section: "programs",
    label: "About Me",
    title: "About Me",
    icon: "person",
    desktop: true,
    size: { w: 560, h: 560 },
    component: About,
  },
  {
    id: "tv",
    section: "programs",
    label: "ShaizTV",
    title: "ShaizTV",
    icon: "tv",
    desktop: true,
    size: { w: 640, h: 600 },
    component: Tv,
  },
  {
    id: "mail",
    section: "programs",
    label: "Mail",
    title: "Mail",
    icon: "mail",
    desktop: true,
    size: { w: 480, h: 560 },
    component: Mail,
  },
  {
    id: "interests",
    section: "programs",
    label: "Interests",
    title: "Interests",
    icon: "heart",
    desktop: true,
    size: { w: 580, h: 480 },
    component: Interests,
  },
  {
    id: "jukebox",
    section: "programs",
    label: "Jukebox",
    title: "Jukebox",
    icon: "cassette",
    desktop: true,
    size: { w: 480, h: 600 },
    component: Jukebox,
  },
  {
    id: "games",
    section: "games",
    label: "Bug Sweeper",
    title: "Bug Sweeper",
    icon: "joy",
    desktop: true,
    size: { w: 460, h: 600 },
    component: BugSweeper,
  },
  // Opened from its project page (and the Start menu), not the desktop.
  {
    id: "wordle",
    section: "games",
    label: "Wordle Solver",
    title: "Wordle Solver",
    icon: "tiles",
    desktop: false,
    size: { w: 660, h: 700 },
    component: WordleSolver,
  },
  {
    id: "peck",
    section: "games",
    label: "Peck Race",
    title: "Peck Race",
    icon: "chicken",
    desktop: true,
    size: { w: 640, h: 620 },
    component: PeckRace,
  },
  {
    id: "settings",
    section: "system",
    label: "Settings",
    title: "Settings",
    icon: "gear",
    desktop: true,
    size: { w: 560, h: 620 },
    component: SettingsApp,
  },
  {
    id: "trash",
    section: "system",
    label: "Trash",
    title: "Trash",
    icon: "trash",
    desktop: true,
    size: { w: 420, h: 340 },
    component: Trash,
  },
  // Hidden apps (easter eggs)
  {
    id: "terminal",
    section: "system",
    label: "Terminal",
    title: "Terminal",
    icon: "terminal",
    desktop: false,
    menu: false,
    size: { w: 560, h: 380 },
    component: Terminal,
  },
  {
    id: "oldsite",
    section: "system",
    label: "old_site.zip",
    title: "old_site.zip",
    icon: "zip",
    desktop: false,
    menu: false,
    size: { w: 560, h: 480 },
    component: OldSite,
  },
  {
    id: "notfound",
    section: "system",
    label: "File not found",
    title: "File not found",
    icon: "floppy",
    desktop: false,
    menu: false,
    size: { w: 440, h: 460 },
    component: NotFound,
  },
];

export const appsById = Object.fromEntries(apps.map((a) => [a.id, a])) as Record<AppId, AppDef>;
