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

export interface Backlink {
  from: Entity;
  label: string;
}

export interface Ctx {
  data: LoreData;
  bySlug: Map<string, Entity>;
  backlinks: Map<string, Backlink[]>;
  /** Open an entity in the side panel (keeps the current page). */
  open(slug: string | null): void;
}

export interface ViewInstance {
  select?(slug: string | null, fromOutside: boolean): void;
  destroy?(): void;
}

type ViewName = 'web' | 'timeline' | 'map' | 'codex' | 'questions' | 'design' | 'progress';
const VIEWS: Record<ViewName, (root: HTMLElement, ctx: Ctx) => ViewInstance> = {
  web: graphView,
  timeline: timelineView,
  map: mapsView,
  codex: codexView,
  questions: questionsView,
  design: designView,
  progress: progressView,
};

const viewEl = document.getElementById('view')!;
const topProgressEl = document.getElementById('top-progress') as HTMLAnchorElement;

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
  const view = (path in VIEWS ? path : 'web') as ViewName;
  const e = new URLSearchParams(query).get('e');
  return { view, e };
}

function setHash(view: ViewName, e: string | null) {
  const next = `#/${view}${e ? `?e=${encodeURIComponent(e)}` : ''}`;
  if (location.hash !== next) location.hash = next;
}

function buildCtx(data: LoreData): Ctx {
  const bySlug = new Map(data.entities.map((e) => [e.slug, e]));
  const backlinks = new Map<string, Backlink[]>();
  for (const e of data.entities) {
    for (const l of e.links) {
      if (!backlinks.has(l.to)) backlinks.set(l.to, []);
      backlinks.get(l.to)!.push({ from: e, label: l.label });
    }
  }
  return {
    data,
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
    ctx = buildCtx(await loadData());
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

if (import.meta.hot) {
  import.meta.hot.on('lore-update', () => refresh(false));
}

refresh(true);
