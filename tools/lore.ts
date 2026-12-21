// Reads the lore/ folder and turns it into one JSON object for the website.
// Runs in Node (inside the Vite plugin and in `npm run check`).

import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { marked } from 'marked';
import { DESIGN_STATUSES, ENTITY_TYPES, FLOW_TRACKS, PROJECT_STATUSES, STATUSES } from '../src/types.ts';
import type {
  Brief,
  DesignNote,
  DesignStatus,
  Entity,
  EntityType,
  Flow,
  FlowBeat,
  FlowPart,
  FlowTrack,
  LoreData,
  LoreLink,
  MapUpdate,
  ProgressGoal,
  ProgressItem,
  ProgressSection,
  Project,
  ProjectStatus,
  Question,
  Session,
  Status,
  Story,
} from '../src/types.ts';

const FRONTMATTER = /^﻿?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function htmlToText(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function asString(v: unknown): string {
  if (v === null || v === undefined) return '';
  return String(v).trim();
}

/**
 * Read a "projects" value: a list (projects: [a, b]), one slug (project: a) or a comma list ("a, b").
 * Unknown slugs give a warning. Empty = shared world lore.
 */
function readProjects(v: unknown, known: Set<string>, where: string, warnings: string[]): string[] {
  if (v === undefined || v === null || v === '') return [];
  const list = (Array.isArray(v) ? v.map(asString) : asString(v).split('#')[0].split(',')).map((x) => x.trim()).filter(Boolean);
  for (const p of list) if (!known.has(p)) warnings.push(`${where}: unknown project "${p}" (add lore/projects/${p}.md)`);
  return [...new Set(list)];
}

/** Turn [[slug]] and [[slug|text]] into clickable links. */
function renderBody(md: string, names: Map<string, string>, warn: (m: string) => void, file: string): string {
  const withLinks = md.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, rawSlug: string, text?: string) => {
    const slug = rawSlug.trim();
    if (!names.has(slug)) warn(`${file}: body links to unknown entity "${slug}"`);
    const label = text?.trim() || names.get(slug) || slug;
    return `<a class="xref" href="#" data-slug="${escapeHtml(slug)}">${escapeHtml(label)}</a>`;
  });
  return marked.parse(withLinks, { async: false }) as string;
}

function loadEntities(dir: string, known: Set<string>, warnings: string[]): Entity[] {
  const warn = (m: string) => warnings.push(m);
  if (!fs.existsSync(dir)) {
    warn('lore/entities folder is missing');
    return [];
  }
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();

  // First pass: frontmatter only (so body links can find names).
  const raw: { file: string; slug: string; fm: Record<string, unknown>; body: string }[] = [];
  for (const file of files) {
    const slug = file.replace(/\.md$/, '');
    const text = fs.readFileSync(path.join(dir, file), 'utf8');
    const m = FRONTMATTER.exec(text);
    if (!m) {
      warn(`${file}: no YAML frontmatter (must start with ---)`);
      continue;
    }
    let fm: Record<string, unknown>;
    try {
      fm = (parseYaml(m[1]) ?? {}) as Record<string, unknown>;
    } catch (e) {
      warn(`${file}: YAML error: ${(e as Error).message.split('\n')[0]}`);
      continue;
    }
    raw.push({ file, slug, fm, body: m[2] });
  }

  const names = new Map(raw.map((r) => [r.slug, asString(r.fm.name) || r.slug]));
  const entities: Entity[] = [];

  for (const { file, slug, fm, body } of raw) {
    const name = asString(fm.name);
    if (!name) warn(`${file}: missing "name"`);

    let type = asString(fm.type).toLowerCase() as EntityType;
    if (!ENTITY_TYPES.includes(type)) {
      warn(`${file}: unknown type "${fm.type}" (use one of: ${ENTITY_TYPES.join(', ')})`);
      type = 'concept';
    }

    let status = asString(fm.status).toLowerCase() as Status;
    if (!STATUSES.includes(status)) {
      warn(`${file}: unknown status "${fm.status}" (use canon, draft or open)`);
      status = 'open';
    }

    let era: number | null = null;
    if (fm.era !== undefined && fm.era !== null && fm.era !== '') {
      const n = Number(fm.era);
      if (Number.isFinite(n)) era = n;
      else warn(`${file}: "era" must be a number (it is only used for timeline order)`);
    }

    const links: LoreLink[] = [];
    if (fm.links !== undefined && fm.links !== null) {
      if (!Array.isArray(fm.links)) warn(`${file}: "links" must be a list`);
      else {
        for (const l of fm.links as unknown[]) {
          const obj = (l ?? {}) as Record<string, unknown>;
          const to = asString(obj.to);
          if (!to) {
            warn(`${file}: a link has no "to"`);
            continue;
          }
          if (!names.has(to)) warn(`${file}: links to unknown entity "${to}"`);
          let ls = (asString(obj.status).toLowerCase() || 'canon') as Status;
          if (!STATUSES.includes(ls)) ls = 'open';
          links.push({ to, label: asString(obj.label), status: ls });
        }
      }
    }

    const html = renderBody(body, names, warn, file);
    entities.push({
      slug,
      name: name || slug,
      type,
      status,
      era,
      eraLabel: asString(fm.era_label) || null,
      summary: asString(fm.summary),
      links,
      projects: readProjects(fm.projects ?? fm.project, known, file, warnings),
      html,
      text: htmlToText(html),
    });
  }
  return entities;
}

function parseQuestions(file: string, known: Set<string>, warnings: string[]): LoreData['questions'] {
  const out: LoreData['questions'] = { next: [], answered: [], parked: [] };
  if (!fs.existsSync(file)) {
    warnings.push('lore/questions.md is missing');
    return out;
  }
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const sections = text.split(/^## /m).slice(1);
  for (const sec of sections) {
    const nl = sec.indexOf('\n');
    const title = sec.slice(0, nl === -1 ? undefined : nl).trim().toLowerCase();
    const key = title.startsWith('next') ? 'next' : title.startsWith('answer') ? 'answered' : title.startsWith('park') ? 'parked' : null;
    if (!key) continue;
    const items = sec.split(/^### /m).slice(1);
    for (const item of items) {
      const lines = item.split('\n');
      const heading = lines.shift()!.trim();
      const [idPart, ...topicParts] = heading.split('·');
      const q: Question = { id: idPart.trim(), topic: topicParts.join('·').trim(), about: [], q: '', projects: [] };
      let last: keyof Question | null = null;
      for (const line of lines) {
        const m = /^(About|Q|Answer|Date|Updated|Parked|Note|Project|Projects):\s*(.*)$/.exec(line.trim());
        if (m) {
          if (m[1].startsWith('Project')) {
            q.projects = readProjects(m[2], known, `questions.md: ${q.id}`, warnings);
            last = null;
            continue;
          }
          const k = m[1].toLowerCase() as keyof Question;
          if (k === 'about') q.about = m[2].split(',').map((s) => s.trim()).filter(Boolean);
          else (q as unknown as Record<string, string>)[k] = m[2].trim();
          last = k;
        } else if (line.trim() && last && last !== 'about') {
          const rec = q as unknown as Record<string, string>;
          rec[last] = `${rec[last] ?? ''} ${line.trim()}`.trim();
        }
      }
      if (!q.q) warnings.push(`questions.md: ${q.id} has no "Q:" line`);
      out[key].push(q);
    }
  }
  return out;
}

/** Game design notes in lore/design/<slug>.md (optional folder). */
function loadDesign(dir: string, entities: Entity[], known: Set<string>, warnings: string[]): DesignNote[] {
  if (!fs.existsSync(dir)) return [];
  const names = new Map(entities.map((e) => [e.slug, e.name]));
  const notes: DesignNote[] = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
    const where = `design/${file}`;
    const warn = (m: string) => warnings.push(m);
    const m = FRONTMATTER.exec(fs.readFileSync(path.join(dir, file), 'utf8'));
    if (!m) {
      warn(`${where}: no YAML frontmatter (must start with ---)`);
      continue;
    }
    let fm: Record<string, unknown>;
    try {
      fm = (parseYaml(m[1]) ?? {}) as Record<string, unknown>;
    } catch (e) {
      warn(`${where}: YAML error: ${(e as Error).message.split('\n')[0]}`);
      continue;
    }
    const title = asString(fm.title);
    if (!title) warn(`${where}: missing "title"`);
    let status = (asString(fm.status).toLowerCase() || 'idea') as DesignStatus;
    if (!DESIGN_STATUSES.includes(status)) {
      warn(`${where}: unknown status "${fm.status}" (use decided or idea)`);
      status = 'idea';
    }
    const about = Array.isArray(fm.about) ? fm.about.map(asString).filter(Boolean) : [];
    for (const a of about) if (!names.has(a)) warn(`${where}: "about" has unknown entity "${a}"`);
    notes.push({
      slug: file.replace(/\.md$/, ''),
      title: title || file,
      status,
      date: asString(fm.date),
      summary: asString(fm.summary),
      about,
      projects: readProjects(fm.projects ?? fm.project, known, where, warnings),
      html: renderBody(m[2], names, warn, where),
    });
  }
  return notes;
}

/** Goals and checklists in lore/progress.md (optional file). */
function loadProgress(file: string, questions: LoreData['questions'], known: Set<string>, warnings: string[]): ProgressGoal[] {
  if (!fs.existsSync(file)) return [];
  const status = new Map<string, 'answered' | 'parked' | 'next'>();
  for (const q of questions.next) status.set(q.id, 'next');
  for (const q of questions.parked) status.set(q.id, 'parked');
  for (const q of questions.answered) status.set(q.id, 'answered');

  const pct = (items: ProgressItem[]) =>
    items.length ? Math.round((100 * items.reduce((s, i) => s + i.value, 0)) / items.length) : 0;

  const goals: ProgressGoal[] = [];
  let goal: ProgressGoal | null = null;
  let section: ProgressSection | null = null;
  const lines = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n');
  for (const line of lines) {
    const g = /^## Goal:\s*(.+)$/.exec(line);
    if (g) {
      goal = { title: g[1].trim(), intro: '', sections: [], briefs: [], projects: [], percent: 0, done: 0, total: 0 };
      section = null;
      goals.push(goal);
      continue;
    }
    if (/^## /.test(line)) {
      goal = null; // a non-goal section (like notes) ends the current goal
      continue;
    }
    if (!goal) continue;
    const pj = /^Projects?:\s*(.+)$/.exec(line.trim());
    if (pj && !section) {
      goal.projects = readProjects(pj[1], known, `progress.md: "${goal.title}"`, warnings);
      continue;
    }
    const s = /^### (.+)$/.exec(line);
    if (s) {
      section = { title: s[1].trim(), items: [], percent: 0 };
      goal.sections.push(section);
      continue;
    }
    const it = /^\s*- \[( |x|X)\]\s*(.+)$/.exec(line);
    if (it) {
      if (!section) {
        section = { title: '', items: [], percent: 0 };
        goal.sections.push(section);
      }
      const text = it[2].trim();
      const qids = [...new Set(text.match(/Q-\d{3,}/g) ?? [])];
      const answered: string[] = [];
      const parked: string[] = [];
      const waiting: string[] = [];
      for (const id of qids) {
        const st = status.get(id);
        if (!st) warnings.push(`progress.md: "${goal.title}" uses unknown question ${id}`);
        else if (st === 'answered') answered.push(id);
        else if (st === 'parked') parked.push(id);
        else waiting.push(id);
      }
      const checked = it[1] !== ' ';
      const value = checked ? 1 : qids.length ? answered.length / qids.length : 0;
      section.items.push({
        text,
        qids,
        checked,
        value,
        state: value >= 1 ? 'done' : value > 0 ? 'partial' : 'todo',
        answered,
        parked,
        waiting,
      });
      continue;
    }
    if (!section && line.trim() && !goal.intro) goal.intro = line.trim();
  }

  for (const gl of goals) {
    for (const sec of gl.sections) sec.percent = pct(sec.items);
    const all = gl.sections.flatMap((sec) => sec.items);
    gl.percent = pct(all);
    gl.total = all.length;
    gl.done = all.filter((i) => i.state === 'done').length;
  }
  return goals;
}

/**
 * Reference sheets in lore/briefs/*.md. Frontmatter: title, goal (the goal title in progress.md), summary.
 * Each brief is attached to its goal and shown as a collapsible box in the Progress tab.
 */
function attachBriefs(dir: string, goals: ProgressGoal[], entities: Entity[], warnings: string[]): void {
  if (!fs.existsSync(dir)) return;
  const warn = (m: string) => warnings.push(m);
  const names = new Map(entities.map((e) => [e.slug, e.name]));
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
    const where = `briefs/${file}`;
    const m = FRONTMATTER.exec(fs.readFileSync(path.join(dir, file), 'utf8'));
    if (!m) {
      warn(`${where}: no YAML frontmatter (must start with ---)`);
      continue;
    }
    let fm: Record<string, unknown>;
    try {
      fm = (parseYaml(m[1]) ?? {}) as Record<string, unknown>;
    } catch (e) {
      warn(`${where}: YAML error: ${(e as Error).message.split('\n')[0]}`);
      continue;
    }
    const goalTitle = asString(fm.goal);
    const goal = goals.find((g) => g.title === goalTitle);
    if (!goal) {
      warn(`${where}: "goal" must match a goal title in progress.md (got "${goalTitle}")`);
      continue;
    }
    const brief: Brief = {
      slug: file.replace(/\.md$/, ''),
      title: asString(fm.title) || file,
      summary: asString(fm.summary),
      html: renderBody(m[2], names, warn, where),
    };
    goal.briefs.push(brief);
  }
}

export const MAP_IMAGE = /\.(png|jpe?g|webp|gif|svg)$/i;

/**
 * Map versions in lore/maps/<slug>.md. Frontmatter: title, date, version, image (a file in lore/maps), summary.
 * Newest first. The images are served at maps/<file> (see vite.config.ts).
 */
function loadMaps(dir: string, entities: Entity[], known: Set<string>, warnings: string[]): MapUpdate[] {
  if (!fs.existsSync(dir)) return [];
  const warn = (m: string) => warnings.push(m);
  const names = new Map(entities.map((e) => [e.slug, e.name]));
  const maps: MapUpdate[] = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const where = `maps/${file}`;
    const m = FRONTMATTER.exec(fs.readFileSync(path.join(dir, file), 'utf8'));
    if (!m) {
      warn(`${where}: no YAML frontmatter (must start with ---)`);
      continue;
    }
    let fm: Record<string, unknown>;
    try {
      fm = (parseYaml(m[1]) ?? {}) as Record<string, unknown>;
    } catch (e) {
      warn(`${where}: YAML error: ${(e as Error).message.split('\n')[0]}`);
      continue;
    }
    const image = asString(fm.image);
    if (image) {
      if (!MAP_IMAGE.test(image) || image.includes('/') || image.includes('\\')) warn(`${where}: "image" must be an image file name in lore/maps (got "${image}")`);
      else if (!fs.existsSync(path.join(dir, image))) warn(`${where}: image "${image}" not found in lore/maps`);
    }
    const date = asString(fm.date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) warn(`${where}: "date" must look like 2026-12-09`);
    maps.push({
      slug: file.replace(/\.md$/, ''),
      title: asString(fm.title) || file,
      date,
      version: asString(fm.version),
      summary: asString(fm.summary),
      image: image ? `maps/${encodeURIComponent(image)}` : '',
      projects: readProjects(fm.projects ?? fm.project, known, where, warnings),
      html: renderBody(m[2], names, warn, where),
    });
  }
  return maps.sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug));
}

/** Read the frontmatter + body of every .md file in a folder (sorted by name). */
function readFolder(dir: string, label: string, warnings: string[]): { file: string; fm: Record<string, unknown>; body: string }[] {
  if (!fs.existsSync(dir)) return [];
  const out: { file: string; fm: Record<string, unknown>; body: string }[] = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
    const m = FRONTMATTER.exec(fs.readFileSync(path.join(dir, file), 'utf8'));
    if (!m) {
      warnings.push(`${label}/${file}: no YAML frontmatter (must start with ---)`);
      continue;
    }
    try {
      out.push({ file, fm: (parseYaml(m[1]) ?? {}) as Record<string, unknown>, body: m[2] });
    } catch (e) {
      warnings.push(`${label}/${file}: YAML error: ${(e as Error).message.split('\n')[0]}`);
    }
  }
  return out;
}

/** Games and projects set in Roeirmith: lore/projects/<slug>.md. */
function loadProjects(dir: string, warnings: string[]): { file: string; fm: Record<string, unknown>; body: string }[] {
  return readFolder(dir, 'projects', warnings);
}

function buildProjects(raw: { file: string; fm: Record<string, unknown>; body: string }[], entities: Entity[], warnings: string[]): Project[] {
  const names = new Map(entities.map((e) => [e.slug, e.name]));
  const warn = (m: string) => warnings.push(m);
  return raw
    .map(({ file, fm, body }) => {
      const where = `projects/${file}`;
      const name = asString(fm.name);
      if (!name) warn(`${where}: missing "name"`);
      let status = (asString(fm.status).toLowerCase() || 'idea') as ProjectStatus;
      if (!PROJECT_STATUSES.includes(status)) {
        warn(`${where}: unknown status "${fm.status}" (use ${PROJECT_STATUSES.join(', ')})`);
        status = 'idea';
      }
      const setting = asString(fm.setting);
      if (setting && !names.has(setting)) warn(`${where}: "setting" is an unknown entity "${setting}"`);
      let era: number | null = null;
      if (fm.era !== undefined && fm.era !== null && fm.era !== '') {
        const n = Number(fm.era);
        if (Number.isFinite(n)) era = n;
        else warn(`${where}: "era" must be a number`);
      }
      return {
        slug: file.replace(/\.md$/, ''),
        name: name || file,
        status,
        kind: asString(fm.kind),
        setting,
        when: asString(fm.when),
        era,
        summary: asString(fm.summary),
        html: renderBody(body, names, warn, where),
      };
    })
    .sort((a, b) => (a.era ?? 1e9) - (b.era ?? 1e9) || a.name.localeCompare(b.name));
}

/** Novel-style story texts, one per project: lore/stories/<slug>.md. Frontmatter: project, title, updated, summary. */
function loadStories(dir: string, entities: Entity[], known: Set<string>, warnings: string[]): Story[] {
  const names = new Map(entities.map((e) => [e.slug, e.name]));
  const warn = (m: string) => warnings.push(m);
  return readFolder(dir, 'stories', warnings).map(({ file, fm, body }) => {
    const where = `stories/${file}`;
    const project = asString(fm.project);
    if (!project) warn(`${where}: missing "project"`);
    else if (!known.has(project)) warn(`${where}: unknown project "${project}"`);
    return {
      slug: file.replace(/\.md$/, ''),
      project,
      title: asString(fm.title) || file,
      updated: asString(fm.updated),
      summary: asString(fm.summary),
      html: renderBody(body, names, warn, where),
    };
  });
}

/**
 * Game flows, one per project: lore/flow/<slug>.md. Frontmatter: project, title, updated, summary.
 * "## Part" headings hold "### Step" headings, and each step has "Field: text" lines.
 * Lines that start with ">" are the script of the scene.
 */
function loadFlows(dir: string, entities: Entity[], known: Set<string>, warnings: string[]): Flow[] {
  const names = new Map(entities.map((e) => [e.slug, e.name]));
  const warn = (m: string) => warnings.push(m);
  return readFolder(dir, 'flow', warnings).map(({ file, fm, body }) => {
    const where = `flow/${file}`;
    const project = asString(fm.project);
    if (!known.has(project)) warn(`${where}: unknown project "${project}"`);
    const parts: FlowPart[] = [];
    for (const sec of body.replace(/\r\n/g, '\n').split(/^## /m).slice(1)) {
      const [head, ...steps] = sec.split(/^### /m);
      const [title, ...intro] = head.split('\n');
      parts.push({
        title: title.trim(),
        intro: intro.join(' ').replace(/\s+/g, ' ').trim(),
        beats: steps.map((step) => readBeat(step, names, warn, where)),
      });
    }
    return {
      slug: file.replace(/\.md$/, ''),
      project,
      title: asString(fm.title) || file,
      updated: asString(fm.updated),
      summary: asString(fm.summary),
      lesson: asString(fm.lesson),
      parts,
    };
  });
}

function readBeat(step: string, names: Map<string, string>, warn: (m: string) => void, file: string): FlowBeat {
  const lines = step.split('\n');
  const title = lines.shift()!.trim();
  const where = `${file}: "${title}"`;
  const f: Record<string, string> = {};
  const script: string[] = [];
  let last = '';
  for (const line of lines) {
    if (line.startsWith('>')) {
      script.push(line.replace(/^> ?/, ''));
      continue;
    }
    const m = /^(Status|When|Where|Tracks|About|Play|Tale|Truth|Note):\s*(.*)$/.exec(line.trim());
    if (m) {
      last = m[1].toLowerCase();
      f[last] = m[2].trim();
    } else if (line.trim()) {
      if (last) f[last] += ` ${line.trim()}`;
      else warn(`${where}: this line has no field name: "${line.trim()}"`);
    }
  }
  const list = (v = '') => v.split(',').map((x) => x.trim()).filter(Boolean);
  let status = (f.status ?? '').toLowerCase() as Status;
  if (!STATUSES.includes(status)) {
    warn(`${where}: unknown status "${f.status ?? ''}" (use canon, draft or open)`);
    status = 'open';
  }
  const tracks = list(f.tracks).filter((t): t is FlowTrack => {
    const ok = (FLOW_TRACKS as readonly string[]).includes(t);
    if (!ok) warn(`${where}: unknown track "${t}" (use ${FLOW_TRACKS.join(', ')})`);
    return ok;
  });
  const about = list(f.about);
  for (const a of about) if (!names.has(a)) warn(`${where}: "About" has unknown entity "${a}"`);
  const html = (v?: string) => (v ? renderBody(v, names, warn, where) : '');
  return {
    title,
    status,
    when: f.when ?? '',
    where: f.where ?? '',
    tracks,
    about,
    playHtml: html(f.play),
    taleHtml: html(f.tale),
    truthHtml: html(f.truth),
    noteHtml: html(f.note),
    scriptHtml: html(script.join('\n')),
  };
}

function loadSessions(dir: string): Session[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.md$/.test(f))
    .sort()
    .reverse()
    .map((f) => {
      const text = fs.readFileSync(path.join(dir, f), 'utf8');
      const title = /^#\s+(.+)$/m.exec(text)?.[1].trim() ?? f;
      return { date: f.replace(/\.md$/, ''), title };
    });
}

export function loadLore(loreDir: string): LoreData {
  const warnings: string[] = [];
  const rawProjects = loadProjects(path.join(loreDir, 'projects'), warnings);
  const known = new Set(rawProjects.map((p) => p.file.replace(/\.md$/, '')));
  const entities = loadEntities(path.join(loreDir, 'entities'), known, warnings);
  const questions = parseQuestions(path.join(loreDir, 'questions.md'), known, warnings);
  const slugs = new Set(entities.map((e) => e.slug));
  for (const list of [questions.next, questions.parked]) {
    for (const q of list) {
      for (const a of q.about) {
        if (/^[a-z0-9-]+$/.test(a) && !slugs.has(a)) warnings.push(`questions.md: ${q.id} is about unknown entity "${a}"`);
      }
    }
  }
  const progress = loadProgress(path.join(loreDir, 'progress.md'), questions, known, warnings);
  attachBriefs(path.join(loreDir, 'briefs'), progress, entities, warnings);
  return {
    projects: buildProjects(rawProjects, entities, warnings),
    stories: loadStories(path.join(loreDir, 'stories'), entities, known, warnings),
    flows: loadFlows(path.join(loreDir, 'flow'), entities, known, warnings),
    entities,
    maps: loadMaps(path.join(loreDir, 'maps'), entities, known, warnings),
    questions,
    design: loadDesign(path.join(loreDir, 'design'), entities, known, warnings),
    progress,
    sessions: loadSessions(path.join(loreDir, 'sessions')),
    warnings,
    builtAt: new Date().toISOString(),
  };
}
