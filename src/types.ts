// Shared types for the lore data. Used by the website (src/) and by the loader (tools/).

export const ENTITY_TYPES = [
  'god',
  'shade',
  'place',
  'event',
  'faction',
  'item',
  'concept',
  'character',
] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

export const STATUSES = ['canon', 'draft', 'open'] as const;
export type Status = (typeof STATUSES)[number];

export interface LoreLink {
  to: string;
  label: string;
  status: Status;
}

export interface Entity {
  slug: string;
  name: string;
  type: EntityType;
  status: Status;
  era: number | null;
  eraLabel: string | null;
  summary: string;
  links: LoreLink[];
  /** Games/projects this belongs to. Empty = shared world lore (usable by every project). */
  projects: string[];
  html: string; // body rendered to HTML
  text: string; // body as plain text (for search)
}

export interface Question {
  id: string;
  topic: string;
  about: string[];
  q: string;
  answer?: string;
  date?: string;
  updated?: string;
  parked?: string;
  note?: string;
  /** Empty = world lore (shown for every project). */
  projects: string[];
}

export const DESIGN_STATUSES = ['decided', 'idea'] as const;
export type DesignStatus = (typeof DESIGN_STATUSES)[number];

/** A game design note: why a feature exists, in lore and in game terms. */
export interface DesignNote {
  slug: string;
  title: string;
  status: DesignStatus;
  date: string;
  summary: string;
  about: string[];
  projects: string[];
  html: string;
}

export type ProgressState = 'done' | 'partial' | 'todo';

/** One line in lore/progress.md. */
export interface ProgressItem {
  text: string;
  qids: string[];
  /** Ticked by hand with [x]. */
  checked: boolean;
  /** 0..1 — 1 if checked, else the share of its questions that are answered. */
  value: number;
  state: ProgressState;
  answered: string[];
  parked: string[];
  waiting: string[];
}

export interface ProgressSection {
  title: string;
  items: ProgressItem[];
  percent: number;
}

/** A reference sheet for a goal (lore/briefs/<slug>.md), shown as a collapsible box. */
export interface Brief {
  slug: string;
  title: string;
  summary: string;
  html: string;
}

/** One goal = one progress bar. */
export interface ProgressGoal {
  title: string;
  intro: string;
  sections: ProgressSection[];
  briefs: Brief[];
  projects: string[];
  percent: number;
  done: number;
  total: number;
}

export interface Session {
  date: string;
  title: string;
}

/** One version of the world map (lore/maps/<slug>.md + its image). Shown in the "Map" tab. */
export interface MapUpdate {
  slug: string;
  title: string;
  date: string;
  /** Short label like "v1" or "First draft". */
  version: string;
  summary: string;
  /** URL of the image, relative to the site ("maps/<file>"), or "" if none. */
  image: string;
  projects: string[];
  html: string;
}

export const PROJECT_STATUSES = ['active', 'idea', 'paused', 'done'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

/** One game or project set in Roeirmith (lore/projects/<slug>.md). */
export interface Project {
  slug: string;
  name: string;
  status: ProjectStatus;
  /** What kind of game it is, like "open world, sword combat". */
  kind: string;
  /** Entity slug of the main place, if any. */
  setting: string;
  /** Text: when in Roeirmith's history it is set. */
  when: string;
  /** Number for ordering projects in Roeirmith's history (same scale as entity era). */
  era: number | null;
  summary: string;
  html: string;
}

/** A project's story so far, written like a novel (lore/stories/<project>.md). Shown in the "Story" tab. */
export interface Story {
  slug: string;
  /** The project slug this story belongs to. */
  project: string;
  title: string;
  updated: string;
  summary: string;
  html: string;
}

/** How a step of the game tells its story. Order = the order of the chips. */
export const FLOW_TRACKS = ['narrator', 'letter', 'song', 'journal', 'logs'] as const;
export type FlowTrack = (typeof FLOW_TRACKS)[number];

/** One step of a game, in play order. The *Html fields are "" when the file leaves them out. */
export interface FlowBeat {
  title: string;
  status: Status;
  when: string;
  where: string;
  tracks: FlowTrack[];
  about: string[];
  playHtml: string;
  taleHtml: string;
  truthHtml: string;
  noteHtml: string;
  /** The exact words of a scene (the "> " lines), or "". */
  scriptHtml: string;
}

export interface FlowPart {
  title: string;
  intro: string;
  beats: FlowBeat[];
}

/** A game from start to end, in play order (lore/flow/<project>.md). Shown in the "Timeline" tab. */
export interface Flow {
  slug: string;
  project: string;
  title: string;
  updated: string;
  summary: string;
  /** The core lesson of the game, or "". */
  lesson: string;
  parts: FlowPart[];
}

export interface LoreData {
  projects: Project[];
  stories: Story[];
  flows: Flow[];
  entities: Entity[];
  maps: MapUpdate[];
  questions: { next: Question[]; answered: Question[]; parked: Question[] };
  design: DesignNote[];
  progress: ProgressGoal[];
  sessions: Session[];
  warnings: string[];
  builtAt: string;
}
