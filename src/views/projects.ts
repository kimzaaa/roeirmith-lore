import type { Ctx, ViewInstance } from '../main';
import type { Project } from '../types';
import { esc, typeDot } from '../theme';

const STATUS_LABEL: Record<Project['status'], string> = {
  active: 'Active',
  idea: 'Idea',
  paused: 'Paused',
  done: 'Done',
};

/** All games and projects set in Roeirmith, in the order of Roeirmith's history. */
export function projectsView(root: HTMLElement, ctx: Ctx): ViewInstance {
  const projects = ctx.all.projects ?? [];
  const count = (slug: string) => ctx.all.entities.filter((e) => e.projects.includes(slug)).length;
  const shared = ctx.all.entities.filter((e) => e.projects.length === 0).length;

  const card = (p: Project) => {
    const setting = p.setting ? ctx.bySlug.get(p.setting) : undefined;
    return `<article class="project-card${ctx.project === p.slug ? ' is-chosen' : ''}">
        <div class="design-head">
          <h2>${esc(p.name)}</h2>
          <span class="design-status project-${esc(p.status)}">${STATUS_LABEL[p.status]}</span>
        </div>
        ${p.summary ? `<p class="design-summary">${esc(p.summary)}</p>` : ''}
        <dl class="project-facts">
          ${p.kind ? `<dt>Kind of game</dt><dd>${esc(p.kind)}</dd>` : ''}
          ${p.when ? `<dt>When</dt><dd>${esc(p.when)}</dd>` : ''}
          ${setting ? `<dt>Where</dt><dd><a href="#" class="tag" data-slug="${esc(setting.slug)}">${typeDot(setting.type)}${esc(setting.name)}</a></dd>` : ''}
          <dt>Own entries</dt><dd>${count(p.slug)}</dd>
        </dl>
        <div class="prose">${p.html}</div>
        <p class="file muted">lore/projects/${esc(p.slug)}.md</p>
      </article>`;
  };

  root.innerHTML = `
    <div class="page">
      <h1>Projects</h1>
      <p class="muted">Roeirmith is one world for many games. Each game has its own entries.
        Entries with no project are <strong>shared world lore</strong> (${shared} entries): every game can use them.
        Pick a project in the top bar to see only its lore (plus the shared world lore).</p>
      ${projects.length ? projects.map(card).join('') : '<p class="empty">No projects yet. Add them in lore/projects/.</p>'}
    </div>`;
  return {};
}
