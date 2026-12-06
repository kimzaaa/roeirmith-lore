// Reads the lore/ folder and turns it into one JSON object for the website.
// Runs in Node (inside the Vite plugin and in `npm run check`).

import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { marked } from 'marked';
import { DESIGN_STATUSES, ENTITY_TYPES, STATUSES } from '../src/types.ts';
import type { DesignNote, DesignStatus, Entity, EntityType, LoreData, LoreLink, Question, Session, Status } from '../src/types.ts';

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

function loadEntities(dir: string, warnings: string[]): Entity[] {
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
      html,
      text: htmlToText(html),
    });
  }
  return entities;
}

function parseQuestions(file: string, warnings: string[]): LoreData['questions'] {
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
      const q: Question = { id: idPart.trim(), topic: topicParts.join('·').trim(), about: [], q: '' };
      let last: keyof Question | null = null;
      for (const line of lines) {
        const m = /^(About|Q|Answer|Date|Updated|Parked|Note):\s*(.*)$/.exec(line.trim());
        if (m) {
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
function loadDesign(dir: string, entities: Entity[], warnings: string[]): DesignNote[] {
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
      html: renderBody(m[2], names, warn, where),
    });
  }
  return notes;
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
  const entities = loadEntities(path.join(loreDir, 'entities'), warnings);
  const questions = parseQuestions(path.join(loreDir, 'questions.md'), warnings);
  const slugs = new Set(entities.map((e) => e.slug));
  for (const list of [questions.next, questions.parked]) {
    for (const q of list) {
      for (const a of q.about) {
        if (/^[a-z0-9-]+$/.test(a) && !slugs.has(a)) warnings.push(`questions.md: ${q.id} is about unknown entity "${a}"`);
      }
    }
  }
  return {
    entities,
    questions,
    design: loadDesign(path.join(loreDir, 'design'), entities, warnings),
    sessions: loadSessions(path.join(loreDir, 'sessions')),
    warnings,
    builtAt: new Date().toISOString(),
  };
}
