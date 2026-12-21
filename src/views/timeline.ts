import type { Ctx, ViewInstance } from '../main';
import { FLOW_TRACKS, type Entity, type Flow, type FlowBeat, type FlowTrack } from '../types';
import { esc, statusBadge, TYPE_COLORS, TYPE_LABELS, typeDot } from '../theme';

type Mode = 'flow' | 'history';
const MODE_KEY = 'roeirmith-timeline';

const TRACK_LABELS: Record<FlowTrack, string> = {
  narrator: 'Narrator',
  letter: "Dad's message",
  song: 'Song',
  journal: "Dad's journal",
  logs: "Grandpa's logs",
};

function card(e: Entity): string {
  return `<button class="tl-card status-${e.status}" data-slug="${esc(e.slug)}" data-id="${esc(e.slug)}" style="--c:${TYPE_COLORS[e.type]}">
    <span class="tl-name">${typeDot(e.type)}${esc(e.name)} ${statusBadge(e.status)}</span>
    ${e.summary ? `<span class="tl-summary">${esc(e.summary)}</span>` : ''}
    ${e.type !== 'event' ? `<span class="muted small">${TYPE_LABELS[e.type]}</span>` : ''}
  </button>`;
}

/** The history of the world: every entity with an era, oldest first. */
function historyHtml(ctx: Ctx): string {
  const placed = ctx.data.entities.filter((e) => e.era !== null).sort((a, b) => a.era! - b.era! || a.name.localeCompare(b.name));
  const unplaced = ctx.data.entities.filter((e) => e.era === null && e.type === 'event').sort((a, b) => a.name.localeCompare(b.name));
  const projects = ctx.all.projects.filter((p) => !ctx.project || p.slug === ctx.project);

  const groups: { era: number; label: string; items: Entity[] }[] = [];
  for (const e of placed) {
    const g = groups[groups.length - 1];
    if (g && g.era === e.era) g.items.push(e);
    else groups.push({ era: e.era!, label: e.eraLabel ?? `Era ${e.era}`, items: [e] });
  }
  const gamesIn = (era: number) =>
    projects
      .filter((p) => p.era === era)
      .map((p) => `<span class="proj-chip">${esc(p.name)} is set here</span>`)
      .join('');

  return `
    <p class="muted">Oldest at the top. Things in the same era happen around the same time, in an order we don't know yet.</p>
    ${
      groups.length
        ? `<ol class="timeline">${groups
            .map(
              (g) => `<li class="tl-era">
                <div class="tl-marker"></div>
                <h2 class="tl-label">${esc(g.label)} ${gamesIn(g.era)}</h2>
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
    }`;
}

/** One game in play order (lore/flow/<project>.md). */
function flowHtml(flow: Flow, ctx: Ctx): string {
  const used = FLOW_TRACKS.filter((t) => flow.parts.some((p) => p.beats.some((b) => b.tracks.includes(t))));

  const lane = (label: string, html: string, cls: string) =>
    html ? `<div class="flow-lane ${cls}"><h4>${label}</h4>${html}</div>` : '';

  const beat = (b: FlowBeat) => {
    const place = [b.where, b.when].filter(Boolean).map(esc).join(' · ');
    const tracks = b.tracks.length
      ? `<ul class="flow-tracks" aria-label="How the story is told here">${used
          .filter((t) => b.tracks.includes(t))
          .map((t) => `<li class="track-${t}">${TRACK_LABELS[t]}</li>`)
          .join('')}</ul>`
      : '';
    const about = b.about
      .map((slug) => ctx.bySlug.get(slug))
      .filter((e): e is Entity => !!e)
      .map((e) => `<a href="#" data-slug="${esc(e.slug)}">${typeDot(e.type)}${esc(e.name)}</a>`)
      .join('');
    return `<li class="flow-beat status-${b.status}">
      <div class="tl-marker"></div>
      <div class="flow-head">
        <h3>${esc(b.title)}${b.status !== 'canon' ? ` ${statusBadge(b.status)}` : ''}</h3>
        ${place ? `<p class="flow-place">${place}</p>` : ''}
        ${tracks}
      </div>
      <div class="flow-lanes">
        ${lane('You play', b.playHtml, 'lane-play')}
        ${lane('The tale says', b.taleHtml, 'lane-tale')}
        ${lane('The truth', b.truthHtml, 'lane-truth')}
      </div>
      ${b.scriptHtml ? `<details class="flow-script"><summary>Script</summary><div class="prose">${b.scriptHtml}</div></details>` : ''}
      ${b.noteHtml ? `<div class="flow-note">${b.noteHtml}</div>` : ''}
      ${about ? `<p class="flow-about">${about}</p>` : ''}
    </li>`;
  };

  return `<section class="flow">
    <h2 class="flow-title">${esc(flow.title)}</h2>
    ${flow.lesson ? `<blockquote class="flow-lesson">${esc(flow.lesson)}</blockquote>` : ''}
    ${flow.summary ? `<p class="muted">${esc(flow.summary)}${flow.parts.some((p) => p.beats.some((b) => b.status === 'draft')) ? ' Steps marked "draft" are suggestions.' : ''}</p>` : ''}
    ${flow.parts
      .map(
        (p) => `<div class="flow-part">
          <h2 class="tl-label">${esc(p.title)}</h2>
          ${p.intro ? `<p class="flow-intro">${esc(p.intro)}</p>` : ''}
          <ol class="timeline">${p.beats.map(beat).join('')}</ol>
        </div>`,
      )
      .join('')}
    <p class="file muted">lore/flow/${esc(flow.slug)}.md</p>
  </section>`;
}

export function timelineView(root: HTMLElement, ctx: Ctx): ViewInstance {
  const flows = ctx.data.flows ?? [];
  let mode: Mode = flows.length && localStorage.getItem(MODE_KEY) !== 'history' ? 'flow' : 'history';
  let selected: string | null = null;

  const mark = () => {
    root.querySelectorAll('.tl-card.active').forEach((c) => c.classList.remove('active'));
    if (selected) root.querySelector(`.tl-card[data-id="${CSS.escape(selected)}"]`)?.classList.add('active');
  };

  const render = () => {
    const tab = (m: Mode, label: string) => `<button type="button" data-mode="${m}" aria-pressed="${mode === m}">${label}</button>`;
    root.innerHTML = `
      <div class="page">
        <h1>Timeline</h1>
        ${flows.length ? `<div class="tl-switch" role="group" aria-label="Timeline view">${tab('flow', 'Game flow')}${tab('history', 'World history')}</div>` : ''}
        ${mode === 'flow' ? flows.map((f) => flowHtml(f, ctx)).join('') : historyHtml(ctx)}
      </div>`;
    root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) =>
      b.addEventListener('click', () => {
        mode = b.dataset.mode as Mode;
        localStorage.setItem(MODE_KEY, mode);
        render();
        root.querySelector<HTMLButtonElement>(`[data-mode="${mode}"]`)?.focus();
      }),
    );
    mark();
  };
  render();

  return {
    select(slug) {
      selected = slug;
      mark();
    },
  };
}
