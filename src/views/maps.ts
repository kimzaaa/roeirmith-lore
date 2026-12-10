import type { Ctx, ViewInstance } from '../main';
import type { MapUpdate } from '../types';
import { esc } from '../theme';

/** The world map: every version of it, newest first, as a timeline of updates. */
export function mapsView(root: HTMLElement, ctx: Ctx): ViewInstance {
  const maps = ctx.data.maps ?? [];

  const entry = (m: MapUpdate, i: number) => `<li class="tl-era map-entry">
      <span class="tl-marker${i === 0 ? ' map-latest-marker' : ''}" aria-hidden="true"></span>
      <div class="map-meta">
        ${m.date ? `<time>${esc(m.date)}</time>` : ''}
        ${m.version ? `<span class="map-version">${esc(m.version)}</span>` : ''}
        ${i === 0 ? '<span class="map-latest">Latest</span>' : ''}
      </div>
      <h2 class="tl-label">${esc(m.title)}</h2>
      ${m.summary ? `<p class="map-summary">${esc(m.summary)}</p>` : ''}
      ${
        m.image
          ? `<button type="button" class="map-figure" data-full="${esc(m.image)}" title="Click to view it big">
               <img src="./${esc(m.image)}" alt="${esc(m.title)}" loading="lazy" />
               <span class="map-zoom-hint">Click to enlarge</span>
             </button>`
          : ''
      }
      <div class="prose map-desc">${m.html}</div>
    </li>`;

  root.innerHTML = `
    <div class="page">
      <h1>World map</h1>
      <p class="muted">Every version of the map of Bebartas, newest on top. Each update keeps the old drawing, so you can see how the island grew.</p>
      ${maps.length ? `<ol class="timeline map-timeline">${maps.map(entry).join('')}</ol>` : '<p class="empty">No maps yet. Put a drawing and a .md file in lore/maps.</p>'}
    </div>
    <div class="map-lightbox" hidden>
      <button type="button" class="map-lb-close" aria-label="Close">×</button>
      <div class="map-lb-scroll"><img alt="" /></div>
      <p class="map-lb-hint">Click the map to zoom · Esc to close</p>
    </div>`;

  const lb = root.querySelector<HTMLElement>('.map-lightbox')!;
  const lbImg = lb.querySelector<HTMLImageElement>('img')!;

  const close = () => {
    lb.hidden = true;
    lb.classList.remove('zoomed');
  };

  const onClick = (ev: MouseEvent) => {
    const t = ev.target as HTMLElement;
    const fig = t.closest<HTMLElement>('.map-figure');
    if (fig) {
      lbImg.src = `./${fig.dataset.full}`;
      lbImg.alt = fig.querySelector('img')?.alt ?? '';
      lb.hidden = false;
      return;
    }
    if (t === lbImg) {
      lb.classList.toggle('zoomed');
      return;
    }
    if (t.closest('.map-lb-close') || t.classList.contains('map-lb-scroll') || t === lb) close();
  };

  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape' && !lb.hidden) {
      ev.stopPropagation();
      close();
    }
  };

  root.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey, true);
  return {
    destroy() {
      root.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey, true);
    },
  };
}
