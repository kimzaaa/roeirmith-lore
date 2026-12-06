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
  html: string;
}

export interface Session {
  date: string;
  title: string;
}

export interface LoreData {
  entities: Entity[];
  questions: { next: Question[]; answered: Question[]; parked: Question[] };
  design: DesignNote[];
  sessions: Session[];
  warnings: string[];
  builtAt: string;
}
