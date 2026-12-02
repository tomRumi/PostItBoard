import type { Card, RetroView } from './types';
import { sortCards } from './sort';

export type ExportFormat = 'markdown' | 'confluence';
export interface ExportOptions {
  creationDate: boolean;
  exportDate: boolean;
  columnDescriptions: boolean;
  expandGroups: boolean;
  authorNames: boolean;
  votes: boolean;
}
export const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  creationDate: true,
  exportDate: false,
  columnDescriptions: false,
  expandGroups: false,
  authorNames: true,
  votes: true,
};

const date = (ms: number) => {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
};

function title(r: RetroView, o: ExportOptions, now: number) {
  const parts: string[] = [];
  if (o.creationDate) parts.push(date(r.createdAt));
  parts.push(r.name || 'Untitled board');
  if (o.exportDate) parts.push(`exported at ${date(now)}`);
  return parts.join(' - ');
}

function line(c: Card, o: ExportOptions) {
  let s = o.authorNames ? `${c.authorName}: ${c.text}` : c.text;
  if (o.votes && c.score) s += ` (+${c.score})`;
  return s;
}

function publicColumns(r: RetroView) {
  return [...r.columns]
    .sort((a, b) => a.position - b.position)
    .map((col) => ({ col, cards: sortCards(r.cards.filter((c) => c.columnId === col.id && !c.isPrivate), col.sort) }))
    .filter((x) => x.cards.length > 0);
}

function actionPoints(r: RetroView, escape: (s: string) => string = (s) => s) {
  return [...r.actionPoints]
    .sort((a, b) => a.position - b.position)
    .map((a) => `* ${escape(`${a.assignee ? `${a.assignee}: ` : ''}${a.content}`)}`);
}

export function exportMarkdown(r: RetroView, o: ExportOptions, now = Date.now()): string {
  const out = [`# ${title(r, o, now)}`, '', ''];
  for (const { col, cards } of publicColumns(r)) {
    out.push(`## ${col.name}`);
    if (o.columnDescriptions) out.push(col.description || '(no column description)');
    for (const c of cards) {
      if (c.type === 'group') {
        out.push(`* ${o.expandGroups ? '[group] ' : ''}${line(c, o)}`);
        if (o.expandGroups) for (const k of c.children ?? []) out.push(`  * ${line(k, o)}`);
      } else out.push(`* ${line(c, o)}`);
    }
    out.push('');
  }
  out.push('## Action points', ...actionPoints(r), '');
  return out.join('\n');
}

const esc = (s: string) => s.replace(/([-|])/g, '\\$1');

export function exportConfluence(r: RetroView, o: ExportOptions, now = Date.now()): string {
  const cols = publicColumns(r);
  const out = [`h1. ${esc(title(r, o, now))}`, ''];
  if (cols.length) {
    out.push(`||${cols.map((c) => esc(c.col.name)).join('||')}||`);
    if (o.columnDescriptions) out.push(`||${cols.map((c) => esc(c.col.description || '(no column description)')).join('||')}||`);
    const rows = Math.max(...cols.map((c) => c.cards.length));
    for (let i = 0; i < rows; i++) {
      const cells = cols.map(({ cards }) => {
        const c = cards[i];
        if (!c) return ' ';
        if (c.type !== 'group') return esc(line(c, o));
        let s = `${o.expandGroups ? '(group) ' : ''}${esc(line(c, o))}`;
        if (o.expandGroups) for (const k of c.children ?? []) s += `\n* ${esc(line(k, o))}`;
        return s;
      });
      out.push(`|${cells.join('|')}|`);
    }
  }
  out.push('', '', 'h2. Action points', ...actionPoints(r, esc), '');
  return out.join('\n');
}
