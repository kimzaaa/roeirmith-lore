import type { Ctx } from './main';
import { esc, statusBadge, typeDot, TYPE_LABELS } from './theme';

export function renderPanel(el: HTMLElement, ctx: Ctx, slug: string | null) {
  if (!slug) {
    el.hidden = true;
    el.innerHTML = '';
    return;
  }
  const e = ctx.bySlug.get(slug)!;
  const out = e.links
    .map((l) => {
      const target = ctx.bySlug.get(l.to);
      const name = target ? target.name : l.to;
      return `<li>
        <span class="link-label">${esc(l.label || 'linked to')}</span>
        <a href="#" data-slug="${esc(l.to)}" class="${target ? '' : 'missing'}">${target ? typeDot(target.type) : ''}${esc(name)}</a>
        ${l.status !== 'canon' ? statusBadge(l.status) : ''}
      </li>`;
    })
    .join('');
  const back = (ctx.backlinks.get(slug) ?? [])
    .map(
      (b) => `<li>
        <a href="#" data-slug="${esc(b.from.slug)}">${typeDot(b.from.type)}${esc(b.from.name)}</a>
        <span class="link-label">${esc(b.label || 'linked to')}</span> this
      </li>`,
    )
    .join('');
  const qs = ctx.data.questions.next.filter((q) => q.about.includes(slug));
  const parked = ctx.data.questions.parked.filter((q) => q.about.includes(slug));

  el.hidden = false;
  el.innerHTML = `
    <div class="panel-head">
      <button class="close" data-close aria-label="Close">×</button>
      <div class="meta">${typeDot(e.type)}<span>${TYPE_LABELS[e.type]}</span>${statusBadge(e.status)}
        ${e.era !== null ? `<span class="era">${esc(e.eraLabel ?? `Era ${e.era}`)}</span>` : ''}</div>
      <h2>${esc(e.name)}</h2>
      ${e.summary ? `<p class="summary">${esc(e.summary)}</p>` : ''}
      <p class="proj-line">${
        e.projects.length
          ? e.projects
              .map((p) => `<span class="proj-chip">${esc(ctx.all.projects.find((x) => x.slug === p)?.name ?? p)}</span>`)
              .join('')
          : '<span class="proj-chip proj-world">Shared world lore</span>'
      }</p>
    </div>
    <div class="panel-body">
      <article class="prose">${e.html || '<p class="muted">No description yet.</p>'}</article>
      ${out ? `<h3>Links</h3><ul class="links">${out}</ul>` : ''}
      ${back ? `<h3>Linked from</h3><ul class="links">${back}</ul>` : ''}
      ${
        qs.length || parked.length
          ? `<h3>Open questions</h3><ul class="qlist">${[...qs, ...parked]
              .map((q) => `<li><span class="qid">${esc(q.id)}</span> ${esc(q.q)}${q.parked ? ' <em class="muted">(parked)</em>' : ''}</li>`)
              .join('')}</ul>`
          : ''
      }
      <p class="file muted">lore/entities/${esc(e.slug)}.md</p>
    </div>`;
  el.querySelector('[data-close]')!.addEventListener('click', () => ctx.open(null));
  el.scrollTop = 0;
}
