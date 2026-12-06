import type { Ctx, ViewInstance } from '../main';
import type { DesignNote } from '../types';
import { esc, typeDot } from '../theme';

/** Game design notes: why features exist, so they can be re-read later. */
export function designView(root: HTMLElement, ctx: Ctx): ViewInstance {
  const notes = ctx.data.design ?? [];

  const about = (n: DesignNote) =>
    n.about
      .map((a) => {
        const e = ctx.bySlug.get(a);
        return e ? `<a href="#" class="tag" data-slug="${esc(a)}">${typeDot(e.type)}${esc(e.name)}</a>` : `<span class="tag">${esc(a)}</span>`;
      })
      .join('');

  const card = (n: DesignNote) => `<article class="design-note">
      <details open>
        <summary>
          <div class="design-head">
            <h2>${esc(n.title)}</h2>
            <span class="design-status design-${esc(n.status)}">${n.status === 'decided' ? 'Decided' : 'Idea'}</span>
            ${n.date ? `<span class="muted small">${esc(n.date)}</span>` : ''}
          </div>
          ${n.summary ? `<p class="design-summary">${esc(n.summary)}</p>` : ''}
        </summary>
        ${n.about.length ? `<div class="tags">${about(n)}</div>` : ''}
        <div class="prose">${n.html}</div>
      </details>
    </article>`;

  root.innerHTML = `
    <div class="page">
      <h1>Game design</h1>
      <p class="muted">Why the game's features exist: the lore reason and the player reason. Notes for the future.</p>
      ${notes.length ? notes.map(card).join('') : '<p class="empty">No design notes yet.</p>'}
    </div>`;
  return {};
}
