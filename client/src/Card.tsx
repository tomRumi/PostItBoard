import { useState } from 'react';
import type { Ctx } from './Board';
import { useOutsideClick } from './Board';
import type { Card, Color } from '../../shared/types';
import { CARD_MAX_LENGTH, COLORS } from '../../shared/types';
import { DRAG_TYPE } from './Column';
import { PICKER, withEmoji } from './emoji';

export function CardView({ ctx, card, sortable, child }: { ctx: Ctx; card: Card; sortable: boolean; child?: boolean }) {
  const { call, me, retro, canModerate, locked, toast } = ctx;
  const [editing, setEditing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [drop, setDrop] = useState<null | 'before' | 'group'>(null);
  const mine = card.authorId === me;
  const canEdit = !locked && (mine || canModerate);
  const isGroup = card.type === 'group';
  const myVotes = card.userVotes[me] ?? 0;
  const cc = retro.cardCreators;

  const remove = async () => {
    try { await call('deleteCard', { id: card.id }); toast('Card deleted', () => call('restoreCard', { id: card.id })); } catch { /* toast shown */ }
  };
  const saveText = (v: string) => {
    setEditing(false);
    const t = withEmoji(v).trim();
    if (t && t !== card.text) call(isGroup ? 'renameGroup' : 'updateCard', { id: card.id, text: t });
  };

  const dragOver = (e: React.DragEvent) => {
    if (locked || child || card.isPrivate || !e.dataTransfer.types.includes(DRAG_TYPE)) return;
    e.preventDefault();
    e.stopPropagation();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setDrop(sortable && e.clientY - r.top < r.height * 0.25 ? 'before' : 'group');
  };
  const onDrop = (e: React.DragEvent) => {
    const id = e.dataTransfer.getData(DRAG_TYPE);
    const mode = drop;
    setDrop(null);
    if (!id || id === card.id || !mode) return;
    e.preventDefault();
    e.stopPropagation();
    if (mode === 'before') call('moveCard', { id, columnId: card.columnId, beforeId: card.id, publish: true });
    else call('groupCards', { id, targetId: card.id });
  };

  const author = cc.show && !card.isPrivate && (
    <span className={`author ${cc.alwaysVisible ? 'visible' : ''} ${cc.alwaysExpanded ? 'full' : ''}`} title={card.authorName}>{card.authorName}</span>
  );

  return (
    <div className={`card c-${card.color} ${isGroup ? 'group' : ''} ${card.isPrivate ? 'is-private' : ''} ${drop ? 'drop-' + drop : ''} ${child ? 'child' : ''}`}
      draggable={!locked && !editing && (mine || !card.isPrivate)}
      onDragStart={(e) => { e.dataTransfer.setData(DRAG_TYPE, card.id); e.dataTransfer.effectAllowed = 'move'; e.stopPropagation(); }}
      onDragOver={dragOver} onDragLeave={() => setDrop(null)} onDrop={onDrop}>
      {editing ? (
        <textarea autoFocus defaultValue={card.text} maxLength={CARD_MAX_LENGTH}
          onBlur={(e) => saveText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } if (e.key === 'Escape') setEditing(false); }} />
      ) : (
        <p className="text" onDoubleClick={() => canEdit && setEditing(true)}>{card.text}</p>
      )}

      {isGroup && (
        <button className="link small" onClick={() => setExpanded((x) => !x)}>{expanded ? 'Collapse group' : `Expand group (${card.children?.length ?? 0})`}</button>
      )}
      {isGroup && expanded && (
        <div className="children">
          {card.children?.map((k) => (
            <div key={k.id} className="child-row">
              <CardView ctx={ctx} card={k} sortable={false} child />
              {!locked && <button className="icon small" title="Take out of group" onClick={() => call('ungroupCard', { id: k.id })}>⤴</button>}
            </div>
          ))}
        </div>
      )}

      <div className="actions">
        {canEdit && <button className="icon small" title={isGroup ? 'Rename group' : 'Edit'} onClick={() => setEditing(true)}>✎</button>}
        {canEdit && !isGroup && <ColorPicker value={card.color} onChange={(c) => call('updateCard', { id: card.id, color: c })} small />}
        {canEdit && <button className="icon small danger" title="Delete" onClick={remove}>🗑</button>}
        {card.isPrivate && mine && !locked && <button className="icon small ok" title="Publish" onClick={() => call('publishCard', { id: card.id })}>✔</button>}
      </div>

      {!card.isPrivate && !child && (
        <div className="votes">
          <button className="vote" disabled={locked} title="Vote" onClick={() => call('vote', { id: card.id })}>👍</button>
          {retro.hiddenVoting
            ? myVotes > 0 && <span className="score mine">+{myVotes}</span>
            : (card.score ?? 0) > 0 && <span className={`score ${myVotes ? 'mine' : ''}`}>+{card.score}</span>}
          {myVotes > 0 && !locked && <button className="icon small" title="Remove my votes" onClick={() => call('unvote', { id: card.id })}>✕</button>}
        </div>
      )}
      {author}
    </div>
  );
}

export function ColorPicker({ value, onChange, small }: { value: string; onChange: (c: Color) => void; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useOutsideClick(() => setOpen(false));
  return (
    <div className="picker" ref={ref}>
      <button className={`icon ${small ? 'small' : ''}`} title="Card colour" onClick={() => setOpen((o) => !o)}>🎨</button>
      {open && (
        <div className="popover swatches">
          {COLORS.map((c) => <button key={c} className={`swatch c-${c} ${c === value ? 'sel' : ''}`} title={c} onClick={() => { onChange(c); setOpen(false); }} />)}
        </div>
      )}
    </div>
  );
}

export function EmojiButton({ onPick }: { onPick: (e: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useOutsideClick(() => setOpen(false));
  return (
    <div className="picker" ref={ref}>
      <button className="icon" title="Emoji (or type e.g. :rocket:)" onClick={() => setOpen((o) => !o)}>☺</button>
      {open && <div className="popover emojis">{PICKER.map((e) => <button key={e} onClick={() => { onPick(e); setOpen(false); }}>{e}</button>)}</div>}
    </div>
  );
}
