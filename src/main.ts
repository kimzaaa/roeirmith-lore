import './style.css';
import type { Entity, LoreData } from './types';
import { renderPanel } from './panel';
import { esc } from './theme';
import { graphView } from './views/graph';
import { timelineView } from './views/timeline';
import { codexView } from './views/codex';
import { questionsView } from './views/questions';
import { designView } from './views/design';
import { mapsView } from './views/maps';
import { progressBar, progressView } from './views/progress';
import { projectsView } from './views/projects';
import { storyView } from './views/story';

export interface Backlink {
  from: Entity;
  label: string;
}

export interface Ctx {
  /** The lore, filtered to the chosen project (world lore is always included). */
  data: LoreData;
  /** Everything, not filtered. */
  all: LoreData;
  /** The chosen project slug, or "" for all of Roeirmith. */
  project: string;
  /** All entities, also the ones hidden by the project filter. */
  bySlug: Map<string, Entity>;
  backlinks: Map<string, Backlink[]>;
  /** Open an entity in the side panel (keeps the current page). */
  open(slug: string | null): void;
}

export interface ViewInstance {
  select?(slug: string | null, fromOutside: boolean): void;
  destroy?(): void;
}

type ViewName = 'story' | 'web' | 'timeline' | 'map' | 'codex' | 'questions' | 'design' | 'progress' | 'projects';
const VIEWS: Record<ViewName, (root: HTMLElement, ctx: Ctx) => ViewInstance> = {
  story: storyView,
  web: graphView,
  timeline: timelineView,
  map: mapsView,
  codex: codexView,
  questions: questionsView,
  design: designView,
  progress: progressView,
  projects: projectsView,
};

const viewEl = document.getElementById('view')!;
const topProgressEl = document.getElementById('top-progress') as HTMLAnchorElement;
const projectSel = document.getElementById('project-select') as HTMLSelectElement;
const PROJECT_KEY = 'roeirmith-project';
let chosenProject = localStorage.getItem(PROJECT_KEY) ?? '';

/** Keep things with no project (shared world lore) or tagged with the chosen project. */
function inProject(projects: string[] | undefined, p: string): boolean {
  return !p || !projects || projects.length === 0 || projects.includes(p);
}

function filterData(all: LoreData, p: string): LoreData {
  if (!p) return all;
  const entities = all.entities.filter((e) => inProject(e.projects, p));
  const keep = new Set(entities.map((e) => e.slug));
  const keepQ = (list: LoreData['questions']['next']) => list.filter((q) => inProject(q.projects, p));
  return {
    ...all,
    entities: entities.map((e) => ({ ...e, links: e.links.filter((l) => keep.has(l.to) || !all.entities.some((x) => x.slug === l.to)) })),
    questions: { next: keepQ(all.questions.next), answered: keepQ(all.questions.answered), parked: keepQ(all.questions.parked) },
    design: all.design.filter((d) => inProject(d.projects, p)),
    maps: all.maps.filter((m) => inProject(m.projects, p)),
    progress: all.progress.filter((g) => inProject(g.projects, p)),
    stories: (all.stories ?? []).filter((st) => st.project === p),
    flows: (all.flows ?? []).filter((f) => f.project === p),
  };
}

function renderProjectPicker(all: LoreData) {
  const projects = all.projects ?? [];
  if (chosenProject && !projects.some((p) => p.slug === chosenProject)) chosenProject = '';
  projectSel.hidden = projects.length === 0;
  projectSel.innerHTML =
    `<option value="">All of Roeirmith</option>` +
    projects.map((p) => `<option value="${esc(p.slug)}">${esc(p.name)}</option>`).join('');
  projectSel.value = chosenProject;
}

projectSel.addEventListener('change', () => {
  chosenProject = projectSel.value;
  localStorage.setItem(PROJECT_KEY, chosenProject);
  if (!ctx) return;
  ctx = buildCtx(ctx.all);
  renderTopProgress(ctx.data);
  route(true);
});

/** Small bar in the top bar: the first goal in lore/progress.md. */
function renderTopProgress(data: LoreData) {
  const g = data.progress?.[0];
  topProgressEl.hidden = !g;
  if (!g) return;
  topProgressEl.title = `${g.title}: ${g.percent}% (${g.done}/${g.total} items done)`;
  topProgressEl.innerHTML = `<span class="tp-label">${esc(g.title.replace(/^Ready to /i, ''))}</span>${progressBar(g.percent)}<span class="tp-pct">${g.percent}%</span>`;
}
const panelEl = document.getElementById('panel')!;
const toastEl = document.getElementById('toast')!;

let ctx: Ctx | null = null;
let current: { name: ViewName; inst: ViewInstance } | null = null;
let lastSelected: string | null = null;

function parseHash(): { view: ViewName; e: string | null } {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, query = ''] = h.split('?');
  const view = (path in VIEWS ? path : 'story') as ViewName;
  const e = new URLSearchParams(query).get('e');
  return { view, e };
}

function setHash(view: ViewName, e: string | null) {
  const next = `#/${view}${e ? `?e=${encodeURIComponent(e)}` : ''}`;
  if (location.hash !== next) location.hash = next;
}

function buildCtx(all: LoreData): Ctx {
  const data = filterData(all, chosenProject);
  const bySlug = new Map(all.entities.map((e) => [e.slug, e]));
  const backlinks = new Map<string, Backlink[]>();
  for (const e of all.entities) {
    for (const l of e.links) {
      if (!backlinks.has(l.to)) backlinks.set(l.to, []);
      backlinks.get(l.to)!.push({ from: e, label: l.label });
    }
  }
  return {
    data,
    all,
    project: chosenProject,
    bySlug,
    backlinks,
    open(slug) {
      setHash(parseHash().view, slug);
    },
  };
}

function route(forceRerender = false) {
  if (!ctx) return;
  const { view, e } = parseHash();
  document.querySelectorAll<HTMLAnchorElement>('.tabs a').forEach((a) => {
    a.classList.toggle('active', a.dataset.view === view);
  });
  const more = document.querySelector<HTMLDetailsElement>('.tabs .more');
  if (more) {
    more.classList.toggle('active', !!more.querySelector(`a[data-view="${view}"]`));
    more.open = false;
  }
  // Hide the Map tab when the chosen project has no maps.
  const mapTab = document.querySelector<HTMLAnchorElement>('.tabs a[data-view="map"]');
  if (mapTab) mapTab.hidden = (ctx.data.maps ?? []).length === 0;

  if (forceRerender || !current || current.name !== view) {
    current?.inst.destroy?.();
    viewEl.innerHTML = '';
    viewEl.className = `view-${view}`;
    current = { name: view, inst: VIEWS[view](viewEl, ctx) };
    lastSelected = null;
  }

  const selected = e && (ctx.bySlug.has(e) ? e : null);
  renderPanel(panelEl, ctx, selected);
  document.body.classList.toggle('panel-open', !!selected);
  if (selected !== lastSelected || forceRerender) {
    current.inst.select?.(selected, true);
    lastSelected = selected;
  }
}

async function loadData(): Promise<LoreData> {
  const res = await fetch('./lore.json', { cache: 'no-store' });
  if (!res.ok) throw new Error(`Could not load lore.json (${res.status})`);
  return res.json();
}

function toast(msg: string) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout((toast as unknown as { t?: number }).t);
  (toast as unknown as { t?: number }).t = window.setTimeout(() => (toastEl.hidden = true), 2500);
}

async function refresh(initial: boolean) {
  try {
    const all = await loadData();
    renderProjectPicker(all);
    ctx = buildCtx(all);
    renderTopProgress(ctx.data);
    route(true);
    if (!initial) toast('Lore updated');
  } catch (err) {
    viewEl.innerHTML = `<div class="page"><p class="error">${(err as Error).message}</p></div>`;
  }
}

// Clicking anything with data-slug opens that entity.
document.addEventListener('click', (ev) => {
  const t = (ev.target as HTMLElement).closest<HTMLElement>('[data-slug]');
  if (!t || !ctx) return;
  ev.preventDefault();
  ctx.open(t.dataset.slug!);
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && ctx && parseHash().e) ctx.open(null);
});

window.addEventListener('hashchange', () => route());
document.addEventListener('click', (ev) => {
  const more = document.querySelector<HTMLDetailsElement>('.tabs .more');
  if (more?.open && !more.contains(ev.target as Node)) more.open = false;
});

if (import.meta.hot) {
  import.meta.hot.on('lore-update', () => refresh(false));
}

refresh(true);
