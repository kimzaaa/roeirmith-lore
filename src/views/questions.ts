import type { Ctx, ViewInstance } from '../main';
import type { Question } from '../types';
import { esc, typeDot } from '../theme';

export function questionsView(root: HTMLElement, ctx: Ctx): ViewInstance {
  const about = (q: Question) =>
    q.about
      .map((a) => {
        const e = ctx.bySlug.get(a);
        return e ? `<a href="#" class="tag" data-slug="${esc(a)}">${typeDot(e.type)}${esc(e.name)}</a>` : `<span class="tag">${esc(a)}</span>`;
      })
      .join('');

  const item = (q: Question, extra = '') => `<li class="q">
      <div class="q-head"><span class="qid">${esc(q.id)}</span>${q.topic ? `<span class="topic">${esc(q.topic)}</span>` : ''}</div>
      <p class="q-text">${esc(q.q)}</p>
      ${q.about.length ? `<div class="tags">${about(q)}</div>` : ''}
      ${extra}
    </li>`;

  const { next, parked, answered } = ctx.data.questions;
  const sessions = ctx.data.sessions;

  root.innerHTML = `
    <div class="page">
      <h1>Open questions</h1>
      <p class="muted">The interview queue. Most important first.</p>
      <h2 class="section">Next up <span class="count-pill">${next.length}</span></h2>
      ${next.length ? `<ol class="qs">${next.map((q) => item(q)).join('')}</ol>` : '<p class="empty">No questions waiting.</p>'}
      <h2 class="section">Parked <span class="count-pill">${parked.length}</span></h2>
      ${
        parked.length
          ? `<ul class="qs parked">${parked.map((q) => item(q, q.parked ? `<p class="muted small">Parked ${esc(q.parked)}${q.note ? ` — ${esc(q.note)}` : ''}</p>` : '')).join('')}</ul>`
          : '<p class="empty">Nothing parked.</p>'
      }
      <details class="answered">
        <summary><h2 class="section">Answered <span class="count-pill">${answered.length}</span></h2></summary>
        ${
          answered.length
            ? `<ul class="qs">${answered
                .map((q) =>
                  item(
                    q,
                    `<p class="answer">${esc(q.answer ?? '')}</p><p class="muted small">${esc(q.date ?? '')}${q.updated ? ` · updated: ${esc(q.updated)}` : ''}</p>`,
                  ),
                )
                .join('')}</ul>`
            : '<p class="empty">Nothing answered yet.</p>'
        }
      </details>
      ${
        sessions.length
          ? `<h2 class="section">Sessions</h2><ul class="sessions">${sessions
              .map((s) => `<li><span class="qid">${esc(s.date)}</span> ${esc(s.title)}</li>`)
              .join('')}</ul>`
          : ''
      }
    </div>`;
  return {};
}
