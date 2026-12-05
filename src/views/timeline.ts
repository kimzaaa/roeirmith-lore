import type { Ctx, ViewInstance } from '../main';
import type { Entity } from '../types';
import { esc, statusBadge, TYPE_COLORS, TYPE_LABELS, typeDot } from '../theme';

function card(e: Entity): string {
  return `<button class="tl-card status-${e.status}" data-slug="${esc(e.slug)}" data-id="${esc(e.slug)}" style="--c:${TYPE_COLORS[e.type]}">
    <span class="tl-name">${typeDot(e.type)}${esc(e.name)} ${statusBadge(e.status)}</span>
    ${e.summary ? `<span class="tl-summary">${esc(e.summary)}</span>` : ''}
    ${e.type !== 'event' ? `<span class="muted small">${TYPE_LABELS[e.type]}</span>` : ''}
  </button>`;
}

export function timelineView(root: HTMLElement, ctx: Ctx): ViewInstance {
  const placed = ctx.data.entities.filter((e) => e.era !== null).sort((a, b) => a.era! - b.era! || a.name.localeCompare(b.name));
  const unplaced = ctx.data.entities.filter((e) => e.era === null && e.type === 'event').sort((a, b) => a.name.localeCompare(b.name));

  const groups: { era: number; label: string; items: Entity[] }[] = [];
  for (const e of placed) {
    const g = groups[groups.length - 1];
    if (g && g.era === e.era) g.items.push(e);
    else groups.push({ era: e.era!, label: e.eraLabel ?? `Era ${e.era}`, items: [e] });
  }

  root.innerHTML = `
    <div class="page">
      <h1>Timeline</h1>
      <p class="muted">Oldest at the top. Things in the same era happen around the same time, in an order we don't know yet.</p>
      ${
        groups.length
          ? `<ol class="timeline">${groups
              .map(
                (g) => `<li class="tl-era">
                  <div class="tl-marker"></div>
                  <h2 class="tl-label">${esc(g.label)}</h2>
                  <div class="tl-items">${g.items.map(card).join('')}</div>
                </li>`,
              )
              .join('')}</ol>`
          : '<p class="empty">No events have an era yet.</p>'
      }
      ${
        unplaced.length
          ? `<h2 class="section">Not placed in time yet</h2>
             <p class="muted">We know these events happened, but not when.</p>
             <div class="tl-items loose">${unplaced.map(card).join('')}</div>`
          : ''
      }
    </div>`;

  return {
    select(slug) {
      root.querySelectorAll('.tl-card.active').forEach((c) => c.classList.remove('active'));
      if (slug) root.querySelector(`.tl-card[data-id="${CSS.escape(slug)}"]`)?.classList.add('active');
    },
  };
}
