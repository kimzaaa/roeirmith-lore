import cytoscape from 'cytoscape';
import type { Core, ElementDefinition, NodeSingular, Position } from 'cytoscape';
import type { Ctx, ViewInstance } from '../main';
import { ENTITY_TYPES, STATUSES } from '../types';
import type { EntityType } from '../types';
import { esc, TYPE_COLORS, TYPE_LABELS } from '../theme';

// v2: bumped when the layout spacing changed, so old (cramped) saved positions are dropped once.
const POS_KEY = 'lore-graph-positions-v2';

// Shared spacing for the web. Bigger numbers = more room between nodes.
const SPACING = {
  name: 'cose',
  nodeDimensionsIncludeLabels: true,
  nodeRepulsion: () => 1_500_000,
  nodeOverlap: 80,
  idealEdgeLength: () => 220,
  edgeElasticity: () => 100,
  componentSpacing: 300,
  nestingFactor: 1.2,
  gravity: 0.08,
  numIter: 4000,
};
const VIEWPORT_KEY = 'lore-graph-viewport';
const HIDDEN_KEY = 'lore-graph-hidden-types';

const SHAPES: Record<EntityType, cytoscape.Css.NodeShape> = {
  god: 'star',
  shade: 'diamond',
  place: 'round-rectangle',
  event: 'hexagon',
  faction: 'pentagon',
  item: 'round-tag',
  concept: 'octagon',
  character: 'ellipse',
};

function readJson<T>(store: Storage, key: string, fallback: T): T {
  try {
    return JSON.parse(store.getItem(key) ?? '') as T;
  } catch {
    return fallback;
  }
}

export function graphView(root: HTMLElement, ctx: Ctx): ViewInstance {
  root.innerHTML = `
    <div id="cy" class="cy"></div>
    <div class="graph-tools">
      <button data-act="fit" title="Show everything">Fit</button>
      <button data-act="relayout" title="Untangle the web again">Re-arrange</button>
      <button data-act="legend" class="legend-toggle" title="Show legend">Legend</button>
    </div>
    <div class="legend" hidden>
      <div class="legend-title">Types <span class="muted">(tap to hide)</span></div>
      ${ENTITY_TYPES.map(
        (t) => `<button class="legend-type" data-type="${t}"><span class="dot" style="--c:${TYPE_COLORS[t]}"></span>${TYPE_LABELS[t]}</button>`,
      ).join('')}
      <div class="legend-title">Status</div>
      ${STATUSES.map((s) => `<div class="legend-status"><span class="swatch ${s}"></span>${s}</div>`).join('')}
    </div>`;

  const legend = root.querySelector<HTMLElement>('.legend')!;
  if (window.matchMedia('(min-width: 800px)').matches) legend.hidden = false;

  const hidden = new Set<string>(readJson<string[]>(localStorage, HIDDEN_KEY, []));
  const saved = readJson<Record<string, Position>>(localStorage, POS_KEY, {});

  // Build elements.
  const elements: ElementDefinition[] = [];
  const missing = new Set<string>();
  for (const e of ctx.data.entities) {
    elements.push({
      data: { id: e.slug, label: e.status === 'open' ? `${e.name} ?` : e.name, color: TYPE_COLORS[e.type], type: e.type },
      classes: `${e.type} ${e.status}`,
    });
  }
  ctx.data.entities.forEach((e) => {
    e.links.forEach((l, i) => {
      if (!ctx.bySlug.has(l.to) && !missing.has(l.to)) {
        missing.add(l.to);
        elements.push({ data: { id: l.to, label: `${l.to} (missing)`, color: '#666', type: 'missing' }, classes: 'missing' });
      }
      elements.push({
        data: { id: `${e.slug}->${l.to}#${i}`, source: e.slug, target: l.to, label: l.label },
        classes: l.status,
      });
    });
  });

  const cy: Core = cytoscape({
    container: root.querySelector<HTMLElement>('#cy')!,
    elements,
    minZoom: 0.15,
    maxZoom: 3,
    style: [
      {
        selector: 'node',
        style: {
          'background-color': 'data(color)',
          'border-color': 'data(color)',
          'border-width': 2,
          width: 32,
          height: 32,
          label: 'data(label)',
          color: '#dfe6ee',
          'font-size': 14,
          'font-family': 'Georgia, "Times New Roman", serif',
          'text-valign': 'bottom',
          'text-margin-y': 6,
          'text-outline-color': '#0a0d11',
          'text-outline-width': 3,
          'text-wrap': 'wrap',
          'text-max-width': '140px',
          'min-zoomed-font-size': 7,
        },
      },
      ...ENTITY_TYPES.map((t) => ({ selector: `node.${t}`, style: { shape: SHAPES[t] } })),
      { selector: 'node.god', style: { width: 40, height: 40 } },
      { selector: 'node.canon', style: { 'background-opacity': 0.9, 'border-style': 'solid' } },
      { selector: 'node.draft', style: { 'background-opacity': 0.3, 'border-style': 'dashed', 'border-width': 2.5 } },
      { selector: 'node.open', style: { 'background-opacity': 0.08, 'border-style': 'dotted', 'border-width': 3 } },
      { selector: 'node.missing', style: { 'background-opacity': 0, 'border-style': 'dashed', 'border-color': '#777', color: '#999' } },
      {
        selector: 'edge',
        style: {
          width: 1.4,
          'line-color': '#55606f',
          'target-arrow-shape': 'triangle',
          'target-arrow-color': '#55606f',
          'arrow-scale': 0.9,
          'curve-style': 'bezier',
          label: 'data(label)',
          'font-size': 9,
          color: '#a2adbb',
          'text-rotation': 'autorotate',
          'text-background-color': '#0a0d11',
          'text-background-opacity': 0.75,
          'text-background-padding': '2px',
          'min-zoomed-font-size': 8,
        },
      },
      { selector: 'edge.draft', style: { 'line-style': 'dashed', 'line-color': '#7a6a9a', 'target-arrow-color': '#7a6a9a' } },
      { selector: 'edge.open', style: { 'line-style': 'dotted' } },
      { selector: '.faded', style: { opacity: 0.12 } },
      { selector: 'edge.hl', style: { 'line-color': '#cfd8e3', 'target-arrow-color': '#cfd8e3', width: 2, color: '#e8eef5', 'z-index': 10 } },
      { selector: 'node:selected', style: { 'border-color': '#ffffff', 'border-width': 3.5, 'underlay-color': '#ffffff', 'underlay-opacity': 0.12, 'underlay-padding': 8 } },
      { selector: '.type-hidden', style: { display: 'none' } },
    ],
  });

  applyHidden();

  // Positions: reuse old ones so the web does not jump around when the lore changes.
  const known = cy.nodes().filter((n) => !!saved[n.id()]);
  const fresh = cy.nodes().filter((n) => !saved[n.id()]);
  const viewport = readJson<{ zoom: number; pan: Position } | null>(sessionStorage, VIEWPORT_KEY, null);

  if (known.length === 0) {
    runLayout(true);
  } else {
    known.forEach((n) => {
      n.position(saved[n.id()]);
    });
    if (fresh.length) {
      fresh.forEach((n) => {
        const anchor = n.neighborhood('node').filter((m) => !!saved[m.id()]);
        const base = anchor.nonempty() ? saved[anchor[0].id()] : { x: 0, y: 0 };
        n.position({ x: base.x + (Math.random() - 0.5) * 300, y: base.y + (Math.random() - 0.5) * 300 });
      });
      known.lock();
      cy.layout({ ...SPACING, randomize: false, animate: false, fit: false } as cytoscape.LayoutOptions)
        .one('layoutstop', () => {
          known.unlock();
          savePositions();
        })
        .run();
    }
    if (viewport) cy.viewport(viewport);
    else cy.fit(undefined, 40);
  }

  function runLayout(fit: boolean) {
    cy.layout({
      ...SPACING,
      randomize: true,
      animate: !fit,
      animationDuration: 600,
      fit: true,
      padding: 40,
    } as cytoscape.LayoutOptions)
      .one('layoutstop', savePositions)
      .run();
  }

  function savePositions() {
    const pos: Record<string, Position> = {};
    cy.nodes().forEach((n) => {
      pos[n.id()] = { ...n.position() };
    });
    localStorage.setItem(POS_KEY, JSON.stringify(pos));
  }

  let vpTimer: number | undefined;
  cy.on('viewport', () => {
    clearTimeout(vpTimer);
    vpTimer = window.setTimeout(() => sessionStorage.setItem(VIEWPORT_KEY, JSON.stringify({ zoom: cy.zoom(), pan: cy.pan() })), 200);
  });
  cy.on('dragfree', 'node', savePositions);

  cy.on('tap', 'node', (ev) => {
    const n = ev.target as NodeSingular;
    if (n.hasClass('missing')) return;
    highlight(n.id(), false);
    ctx.open(n.id());
  });
  cy.on('tap', (ev) => {
    if (ev.target === cy) ctx.open(null);
  });

  function highlight(slug: string | null, center: boolean) {
    cy.elements().removeClass('faded hl');
    cy.nodes().unselect();
    if (!slug) return;
    const n = cy.getElementById(slug);
    if (n.empty()) return;
    const hood = n.closedNeighborhood();
    cy.elements().not(hood).addClass('faded');
    n.connectedEdges().addClass('hl');
    n.select();
    const p = n.position();
    const ex = cy.extent();
    const inView = p.x > ex.x1 && p.x < ex.x2 && p.y > ex.y1 && p.y < ex.y2;
    if (window.matchMedia('(max-width: 799px)').matches) {
      // On phones the panel covers the bottom of the screen: move the node into the top part.
      const z = cy.zoom();
      cy.animate({ pan: { x: cy.width() / 2 - p.x * z, y: cy.height() * 0.15 - p.y * z }, duration: 350 });
    } else if (center && !inView) {
      cy.animate({ center: { eles: n }, duration: 350 });
    }
  }

  function applyHidden() {
    cy.nodes().forEach((n) => {
      n.toggleClass('type-hidden', hidden.has(n.data('type')));
    });
    root.querySelectorAll<HTMLElement>('.legend-type').forEach((b) => b.classList.toggle('off', hidden.has(b.dataset.type!)));
  }

  root.querySelector('.graph-tools')!.addEventListener('click', (ev) => {
    const act = (ev.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'fit') cy.animate({ fit: { eles: cy.elements(':visible'), padding: 40 }, duration: 300 });
    if (act === 'relayout') runLayout(false);
    if (act === 'legend') legend.hidden = !legend.hidden;
  });
  legend.addEventListener('click', (ev) => {
    const t = (ev.target as HTMLElement).closest<HTMLElement>('[data-type]')?.dataset.type;
    if (!t) return;
    if (hidden.has(t)) hidden.delete(t);
    else hidden.add(t);
    localStorage.setItem(HIDDEN_KEY, JSON.stringify([...hidden]));
    applyHidden();
  });

  // Keep the canvas the right size when the side panel opens or closes.
  const ro = new ResizeObserver(() => cy.resize());
  ro.observe(root);

  if (ctx.data.entities.length === 0) {
    root.insertAdjacentHTML('beforeend', `<p class="empty">${esc('No entities yet.')}</p>`);
  }

  return {
    select(slug) {
      highlight(slug, !!slug);
    },
    destroy() {
      ro.disconnect();
      cy.destroy();
    },
  };
}
