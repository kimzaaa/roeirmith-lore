import type { Ctx, ViewInstance } from '../main';
import type { Story } from '../types';
import { esc } from '../theme';

/** Each project's story so far, written like a novel. Follows the project picker. */
export function storyView(root: HTMLElement, ctx: Ctx): ViewInstance {
  const stories = ctx.data.stories ?? [];
  const projectName = (slug: string) => ctx.all.projects.find((p) => p.slug === slug)?.name ?? slug;

  const chapter = (s: Story) => `<article class="story">
      <p class="story-project">${esc(projectName(s.project))}</p>
      <h1 class="story-title">${esc(s.title)}</h1>
      ${s.summary ? `<p class="story-summary">${esc(s.summary)}</p>` : ''}
      ${s.updated ? `<p class="muted small">Updated ${esc(s.updated)}</p>` : ''}
      <div class="prose story-text">${s.html}</div>
      <p class="file muted">lore/stories/${esc(s.slug)}.md</p>
    </article>`;

  root.innerHTML = `
    <div class="page story-page">
      ${stories.length ? stories.map(chapter).join('<hr class="story-break" />') : '<p class="empty">No story written for this project yet.</p>'}
    </div>`;
  return {};
}
