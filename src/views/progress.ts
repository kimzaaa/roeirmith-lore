import type { Ctx, ViewInstance } from '../main';
import type { Brief, ProgressGoal, ProgressItem } from '../types';
import { esc } from '../theme';

export function progressBar(percent: number, cls = ''): string {
  return `<div class="pbar ${cls}" role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><i style="width:${percent}%"></i></div>`;
}

/** Goals from lore/progress.md: how far the lore is, step by step. */
export function progressView(root: HTMLElement, ctx: Ctx): ViewInstance {
  const goals = ctx.data.progress ?? [];
  const qText = new Map(
    [...ctx.data.questions.next, ...ctx.data.questions.parked, ...ctx.data.questions.answered].map((q) => [q.id, q.q]),
  );

  const qChip = (id: string, state: 'answered' | 'parked' | 'waiting') =>
    `<span class="qchip q-${state}" title="${esc(qText.get(id) ?? '')}">${esc(id)}${state === 'parked' ? ' · parked' : ''}</span>`;

  const item = (i: ProgressItem) => {
    const mark = i.state === 'done' ? '✓' : i.state === 'partial' ? '◐' : '○';
    const text = i.text.replace(/\s*\((?:Q-\d{3,}(?:,\s*)?)+\)\s*$/, '');
    const chips = [
      ...i.answered.map((id) => qChip(id, 'answered')),
      ...i.waiting.map((id) => qChip(id, 'waiting')),
      ...i.parked.map((id) => qChip(id, 'parked')),
    ].join('');
    return `<li class="pitem p-${i.state}">
        <span class="pmark">${mark}</span>
        <span class="ptext">${esc(text)}</span>
        ${chips ? `<span class="pchips">${chips}</span>` : ''}
      </li>`;
  };

  const brief = (b: Brief) => `<details class="brief">
      <summary>
        <span class="brief-title">${esc(b.title)}</span>
        ${b.summary ? `<span class="brief-summary">${esc(b.summary)}</span>` : ''}
      </summary>
      <div class="prose">${b.html}</div>
    </details>`;

  const goal = (g: ProgressGoal) => `<section class="goal">
      <div class="goal-head">
        <h2>${esc(g.title)}</h2>
        <span class="goal-pct">${g.percent}%</span>
      </div>
      ${progressBar(g.percent, 'pbar-big')}
      <p class="muted small">${g.done} of ${g.total} items done${g.intro ? ` · ${esc(g.intro)}` : ''}</p>
      ${(g.briefs ?? []).map(brief).join('')}
      ${g.sections
        .map(
          (s) => `<div class="psection">
            <div class="psection-head"><h3>${esc(s.title)}</h3><span class="muted small">${s.percent}%</span></div>
            ${progressBar(s.percent)}
            <ul class="pitems">${s.items.map(item).join('')}</ul>
          </div>`,
        )
        .join('')}
    </section>`;

  root.innerHTML = `
    <div class="page">
      <h1>Progress</h1>
      <p class="muted">How far the lore is for each goal. An item fills up when its questions are answered.
        ✓ done · ◐ partly · ○ not yet. Hover a question ID to read it.</p>
      ${goals.length ? goals.map(goal).join('') : '<p class="empty">No goals yet. Add them in lore/progress.md.</p>'}
    </div>`;
  return {};
}
