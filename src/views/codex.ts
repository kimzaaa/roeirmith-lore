import type { Ctx, ViewInstance } from '../main';
import { ENTITY_TYPES, STATUSES } from '../types';
import type { Entity } from '../types';
import { esc, statusBadge, TYPE_COLORS, TYPE_LABELS, typeDot } from '../theme';

// Kept between re-renders (for example when the lore updates).
const filters = { q: '', types: new Set<string>(), status: '' };

export function codexView(root: HTMLElement, ctx: Ctx): ViewInstance {
  const warnings = ctx.data.warnings;
  root.innerHTML = `
    <div class="page">
      <h1>Codex</h1>
      ${
        warnings.length
          ? `<details class="warnings"><summary>${warnings.length} problem(s) in the lore files</summary><ul>${warnings
              .map((w) => `<li>${esc(w)}</li>`)
              .join('')}</ul></details>`
          : ''
      }
      <div class="codex-controls">
        <input type="search" class="search" placeholder="Search names, summaries, descriptions…" value="${esc(filters.q)}" aria-label="Search" />
        <div class="chips">
          ${ENTITY_TYPES.map(
            (t) => `<button class="chip" data-type="${t}" style="--c:${TYPE_COLORS[t]}">${typeDot(t)}${TYPE_LABELS[t]}</button>`,
          ).join('')}
        </div>
        <div class="chips">
          <button class="chip" data-status="">All</button>
          ${STATUSES.map((s) => `<button class="chip" data-status="${s}">${s}</button>`).join('')}
        </div>
      </div>
      <p class="count muted"></p>
      <div class="codex-list"></div>
    </div>`;

  const list = root.querySelector<HTMLElement>('.codex-list')!;
  const count = root.querySelector<HTMLElement>('.count')!;
  const input = root.querySelector<HTMLInputElement>('.search')!;

  function matches(e: Entity): boolean {
    if (filters.types.size && !filters.types.has(e.type)) return false;
    if (filters.status && e.status !== filters.status) return false;
    const words = filters.q.toLowerCase().split(/\s+/).filter(Boolean);
    const hay = `${e.name} ${e.slug} ${e.summary} ${e.text}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  }

  function draw() {
    root.querySelectorAll<HTMLElement>('[data-type]').forEach((b) => b.classList.toggle('on', filters.types.has(b.dataset.type!)));
    root.querySelectorAll<HTMLElement>('[data-status]').forEach((b) => b.classList.toggle('on', b.dataset.status === filters.status));
    const items = ctx.data.entities.filter(matches).sort((a, b) => a.name.localeCompare(b.name));
    count.textContent = `${items.length} of ${ctx.data.entities.length} entries`;
    const byType = ENTITY_TYPES.map((t) => ({ t, items: items.filter((e) => e.type === t) })).filter((g) => g.items.length);
    list.innerHTML = byType.length
      ? byType
          .map(
            (g) => `<section>
              <h2 class="section">${typeDot(g.t)}${TYPE_LABELS[g.t]}</h2>
              <div class="cards">${g.items
                .map(
                  (e) => `<button class="card status-${e.status}" data-slug="${esc(e.slug)}" style="--c:${TYPE_COLORS[e.type]}">
                    <span class="card-name">${esc(e.name)} ${statusBadge(e.status)}</span>
                    <span class="card-summary">${esc(e.summary || '—')}</span>
                  </button>`,
                )
                .join('')}</div>
            </section>`,
          )
          .join('')
      : '<p class="empty">Nothing found.</p>';
  }

  input.addEventListener('input', () => {
    filters.q = input.value;
    draw();
  });
  root.querySelector('.codex-controls')!.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.type) {
      const t = b.dataset.type;
      if (filters.types.has(t)) filters.types.delete(t);
      else filters.types.add(t);
    } else if (b.dataset.status !== undefined) {
      filters.status = b.dataset.status;
    }
    draw();
  });
  draw();
  return {};
}
