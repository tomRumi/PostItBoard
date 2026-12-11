import { useState } from 'react';
import type { Ctx } from './Board';
import type { Card, Column, ColumnSort } from '../../shared/types';
import { CARD_MAX_LENGTH } from '../../shared/types';
import { sortCards } from '../../shared/sort';
import { CardView, ColorPicker, EmojiButton } from './Card';
import { withEmoji } from './emoji';

export const DRAG_TYPE = 'application/x-postit-card';

export function ColumnView({ ctx, column }: { ctx: Ctx; column: Column }) {
  const { retro, call, me, canModerate, locked } = ctx;
  const [menu, setMenu] = useState(false);
  const [editName, setEditName] = useState(false);
  const [editDesc, setEditDesc] = useState(false);
  const [over, setOver] = useState(false);
  const pub = sortCards(retro.cards.filter((c) => c.columnId === column.id && !c.isPrivate), column.sort);
  const mine = retro.cards.filter((c) => c.columnId === column.id && c.isPrivate && c.authorId === me).sort((a, b) => a.position - b.position);
  const mod = canModerate && !locked;

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setOver(false);
    const id = e.dataTransfer.getData(DRAG_TYPE);
    if (id) call('moveCard', { id, columnId: column.id, publish: true });
  };

  return (
    <section className="column">
      <div className="col-head">
        {editName && mod ? (
          <input autoFocus defaultValue={column.name} maxLength={120} placeholder="Column name"
            onBlur={(e) => { call('updateColumn', { id: column.id, name: e.target.value }); setEditName(false); }}
            onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditName(false); }} />
        ) : (
          <h2 className={column.name ? '' : 'muted'} onClick={() => setEditName(true)}>{column.name || "Click here to change this column's name"}</h2>
        )}
        <div className="col-tools">
          <label className="sort" title="Sort cards">⇅
            <select value={column.sort} disabled={!mod} onChange={(e) => call('updateColumn', { id: column.id, sort: e.target.value as ColumnSort })}>
              <option value="manual">Manual</option><option value="votes">Votes</option><option value="author">Author</option><option value="color">Color</option>
            </select>
          </label>
          {mod && <button className="icon" onClick={() => setMenu((m) => !m)} title="Column menu">⋮</button>}
          {menu && mod && (
            <div className="menu" onMouseLeave={() => setMenu(false)}>
              <button onClick={() => { setMenu(false); if (confirm('Delete this column and all its cards?')) call('deleteColumn', { id: column.id }); }}>🗑 Delete column</button>
            </div>
          )}
        </div>
      </div>
      {editDesc && mod ? (
        <textarea autoFocus className="col-desc-input" defaultValue={column.description} maxLength={500}
          onBlur={(e) => { call('updateColumn', { id: column.id, description: e.target.value }); setEditDesc(false); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } }} />
      ) : (column.description || mod) ? (
        <p className={`col-desc ${column.description ? '' : 'muted'}`} onClick={() => setEditDesc(true)}>
          {column.description || 'Click to add column description to help participants understand what to do...'}
        </p>
      ) : null}

      <div className={`public ${over ? 'over' : ''}`}
        onDragOver={(e) => { if (!locked && e.dataTransfer.types.includes(DRAG_TYPE)) { e.preventDefault(); setOver(true); } }}
        onDragLeave={() => setOver(false)} onDrop={onDrop}>
        {pub.length === 0 && <p className="empty">No cards yet.</p>}
        {pub.map((c) => <CardView key={c.id} ctx={ctx} card={c} sortable={column.sort === 'manual'} />)}
      </div>

      <PrivateSection ctx={ctx} column={column} cards={mine} />
    </section>
  );
}

function PrivateSection({ ctx, column, cards }: { ctx: Ctx; column: Column; cards: Card[] }) {
  const { call, me, retro, locked, privateFolded, setPrivateFolded } = ctx;
  const [text, setText] = useState('');
  const [color, setColor] = useState<string | null>(null);
  const myColor = (color ?? retro.participants[me]?.color ?? 'green');
  const save = async () => {
    const t = withEmoji(text).trim();
    if (!t) return;
    setText(''); // clear at once so fast typists can start the next card
    try { await call('createCard', { columnId: column.id, text: t.slice(0, CARD_MAX_LENGTH), color: myColor }); } catch { setText((cur) => cur || t); }
  };
  // Folded, the section stays mounted so a half-typed card survives; only the bar shows.
  if (privateFolded) return (
    <button className="private-bar" onClick={() => setPrivateFolded(false)} title="Show private sections">
      ▸ Private · {cards.length}{text.trim() ? ' · draft' : ''}
    </button>
  );
  return (
    <div className="private">
      <div className="private-head">
        <span>Private Section</span>
        <button className="link" disabled={cards.length === 0 || locked} onClick={() => call('publishAll', { columnId: column.id })}>Publish all</button>
      </div>
      <div className="private-cards">
        {cards.map((c) => <CardView key={c.id} ctx={ctx} card={c} sortable={false} />)}
        {!locked && (
          <div className={`card new c-${myColor}`}>
            <textarea value={text} maxLength={CARD_MAX_LENGTH} placeholder={'Type here...\nPress Enter to save.'}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(); } }} />
            <div className="card-foot">
              <ColorPicker value={myColor} onChange={setColor} />
              <EmojiButton onPick={(em) => setText((t) => (t + em).slice(0, CARD_MAX_LENGTH))} />
              <span className="counter">{text.length}/{CARD_MAX_LENGTH}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
