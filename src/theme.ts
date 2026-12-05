import type { EntityType, Status } from './types';

export const TYPE_COLORS: Record<EntityType, string> = {
  god: '#e3c16f',
  shade: '#a98bf0',
  place: '#5fb8a8',
  event: '#e2846a',
  faction: '#6f9fd8',
  item: '#d98bb5',
  concept: '#9fb6c9',
  character: '#8cc97a',
};

export const TYPE_LABELS: Record<EntityType, string> = {
  god: 'God',
  shade: 'Shade',
  place: 'Place',
  event: 'Event',
  faction: 'Faction',
  item: 'Item',
  concept: 'Concept',
  character: 'Character',
};

export const STATUS_LABELS: Record<Status, string> = {
  canon: 'Canon',
  draft: 'Draft (suggestion)',
  open: 'Open (unclear)',
};

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export function typeDot(type: EntityType): string {
  return `<span class="dot" style="--c:${TYPE_COLORS[type]}"></span>`;
}

export function statusBadge(status: Status): string {
  return `<span class="badge status-${status}">${status}</span>`;
}
