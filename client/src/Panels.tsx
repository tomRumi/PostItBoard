import { useState } from 'react';
import type { Ctx } from './Board';
import type { ActionPointSort, Color } from '../../shared/types';
import { COLORS } from '../../shared/types';
import { ReorderColumnsDialog, VotingDialog } from './Dialogs';

function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <aside className="panel">
      <div className="panel-head"><h3>{title}</h3><button className="icon" onClick={onClose} title="Close">✕</button></div>
      {children}
    </aside>
  );
}

const Toggle = ({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) => (
  <label className={`toggle ${disabled ? 'disabled' : ''}`}><input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /><span />{label}</label>
);

/** Your own name, first in the toolbar: the funky name you were given, editable in place. */
export function MyName({ ctx }: { ctx: Ctx }) {
  const { retro, call, me } = ctx;
  const [editing, setEditing] = useState(false);
  const p = retro.participants[me];
  if (!p) return null;
  return editing ? (
    <input autoFocus className="my-name-input" aria-label="Your name" defaultValue={p.name} maxLength={40}
      onFocus={(e) => e.target.select()}
      onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== p.name) call('rename', { name: v }); setEditing(false); }}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditing(false); }} />
  ) : (
    <button className="my-name" title="Change your name" onClick={() => setEditing(true)}>
      <span className={`dot c-${p.color}`} />{p.name} <span className="muted">✎</span>
    </button>
  );
}

export function ParticipantsPanel({ ctx, onClose }: { ctx: Ctx; onClose: () => void }) {
  const { retro, call, me, canModerate, locked } = ctx;
  const [editing, setEditing] = useState(false);
  const cc = retro.cardCreators;
  const mod = canModerate && !locked;
  const people = Object.entries(retro.participants).sort(([a, x], [b, y]) => (a === me ? -1 : b === me ? 1 : Number(y.online) - Number(x.online) || x.name.localeCompare(y.name)));
  return (
    <Panel title="Participants" onClose={onClose}>
      <h4>Settings</h4>
      <Toggle label="Show card creators" checked={cc.show} disabled={!mod} onChange={(v) => call('setCardCreators', { show: v })} />
      <div className="indent">
        <Toggle label="Always visible" checked={cc.alwaysVisible} disabled={!mod || !cc.show} onChange={(v) => call('setCardCreators', { alwaysVisible: v })} />
        <Toggle label="Always show full names" checked={cc.alwaysExpanded} disabled={!mod || !cc.show} onChange={(v) => call('setCardCreators', { alwaysExpanded: v })} />
      </div>
      <h4>People ({Object.values(retro.participants).filter((p) => p.online).length} online)</h4>
      <ul className="people">
        {people.map(([id, p]) => (
          <li key={id} className={p.online ? '' : 'offline'}>
            <span className={`dot c-${p.color}`} />
            {id === me && editing ? (
              <input autoFocus defaultValue={p.name} maxLength={40}
                onBlur={(e) => { if (e.target.value.trim()) call('rename', { name: e.target.value }); setEditing(false); }}
                onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditing(false); }} />
            ) : (
              <span className="pname" onClick={() => id === me && setEditing(true)}>
                {id === me && <button className="icon small" title="Change your name">✎</button>}
                {p.name}{id === me && ' (you)'}
                {retro.managers.includes(id) && <span className="tag">facilitator</span>}
                {retro.readinessAsked && retro.readyUsers.includes(id) && <span className="tag ok">ready</span>}
              </span>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function ActionPointsPanel({ ctx, onClose }: { ctx: Ctx; onClose: () => void }) {
  const { retro, call, locked } = ctx;
  const [text, setText] = useState('');
  const names = Object.values(retro.participants).map((p) => p.name);
  const s = retro.actionPointSort;
  const list = [...retro.actionPoints].sort((a, b) =>
    s === 'created' ? a.createdAt - b.createdAt
    : s === 'due' ? (a.dueDate || '9999').localeCompare(b.dueDate || '9999')
    : s === 'assignee' ? (a.assignee || '￿').localeCompare(b.assignee || '￿')
    : a.position - b.position);
  const add = async () => { const t = text; if (!t.trim()) return; setText(''); try { await call('createActionPoint', { content: t }); } catch { setText((cur) => cur || t); } };
  return (
    <Panel title="Action points" onClose={onClose}>
      <label className="row">Sort by
        <select value={s} onChange={(e) => call('sortActionPoints', { sort: e.target.value as ActionPointSort })} disabled={locked}>
          <option value="none">None</option><option value="created">Created date</option><option value="due">Due date</option><option value="assignee">Assignee</option>
        </select>
      </label>
      {!locked && (
        <div className="ap-new">
          <textarea value={text} placeholder="What will you do? (Enter to add, Shift+Enter for a new line)" onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); add(); } }} />
          <button className="primary" onClick={add}>Add</button>
        </div>
      )}
      {list.length === 0 && <p className="muted">No action points yet.</p>}
      <ul className="aps">
        {list.map((ap) => (
          <li key={ap.id} className={ap.completed ? 'done' : ''}>
            <input type="checkbox" checked={ap.completed} disabled={locked} title="Completed" onChange={(e) => call('updateActionPoint', { id: ap.id, completed: e.target.checked })} />
            <div className="ap-body">
              <textarea key={ap.content} defaultValue={ap.content} disabled={locked}
                onBlur={(e) => e.target.value.trim() && e.target.value !== ap.content && call('updateActionPoint', { id: ap.id, content: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } }} />
              <div className="ap-meta">
                <input list="ap-names" placeholder="Assignee" key={'a' + ap.assignee} defaultValue={ap.assignee} disabled={locked} maxLength={60}
                  onBlur={(e) => e.target.value !== ap.assignee && call('updateActionPoint', { id: ap.id, assignee: e.target.value })} />
                <input type="date" value={ap.dueDate} disabled={locked} onChange={(e) => call('updateActionPoint', { id: ap.id, dueDate: e.target.value })} />
                {s === 'none' && !locked && <>
                  <button className="icon small" title="Move up" onClick={() => call('moveActionPoint', { id: ap.id, dir: 'up' })}>↑</button>
                  <button className="icon small" title="Move down" onClick={() => call('moveActionPoint', { id: ap.id, dir: 'down' })}>↓</button>
                </>}
                {!locked && <button className="icon small danger" title="Delete" onClick={() => call('deleteActionPoint', { id: ap.id })}>🗑</button>}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <datalist id="ap-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
    </Panel>
  );
}

export function OptionsPanel({ ctx, onClose, singleColumn, setSingleColumn }: { ctx: Ctx; onClose: () => void; singleColumn: boolean; setSingleColumn: (v: boolean) => void }) {
  const { retro, call, me, canModerate, locked } = ctx;
  const [dialog, setDialog] = useState<null | 'voting' | 'reorder' | 'color'>(null);
  const isManager = retro.managers.includes(me);
  const mod = canModerate && !locked;
  return (
    <Panel title="Options" onClose={onClose}>
      <h4>My preferences</h4>
      <button className="opt" disabled={locked} onClick={() => setDialog('color')}>🎨 Change default card color</button>
      <h4>Display settings</h4>
      <button className="opt" disabled={!mod} onClick={() => setDialog('reorder')}>⇄ Reorder columns</button>
      <button className="opt" onClick={() => setSingleColumn(!singleColumn)}>▭ {singleColumn ? 'Disable' : 'Enable'} single column view</button>
      <h4>Voting settings</h4>
      <button className="opt" disabled={!mod} onClick={() => setDialog('voting')}>👍 Configure voting</button>
      <button className="opt" disabled={!mod} onClick={() => confirm('Remove all votes from every card?') && call('resetVotes')}>✕ Remove all votes</button>
      <h4>Moderation settings</h4>
      <button className="opt" disabled={locked || retro.managers.length > 0} onClick={() => call('claim')}>
        ★ {isManager ? 'You are the facilitator' : retro.managers.length ? 'Claimed by another facilitator' : 'Claim retrospective'}
      </button>
      <Toggle label="Disable moderation for others" checked={retro.moderationManagersOnly} disabled={!isManager || locked} onChange={(v) => call('setModerationManagersOnly', { value: v })} />
      <Toggle label="Ask users for readiness" checked={retro.readinessAsked} disabled={!mod} onChange={(v) => call('setReadinessAsked', { value: v })} />
      {retro.readinessAsked && <button className="opt" disabled={!mod} onClick={() => call('resetReadiness')}>↺ Reset readiness</button>}
      <h4>Danger zone</h4>
      {locked
        ? <button className="opt" disabled={!canModerate} onClick={() => call('unlock')}>🔓 Unlock retrospective</button>
        : <button className="opt" disabled={!mod} onClick={() => confirm('Lock the board? Nobody can change it until it is unlocked.') && call('lock')}>🔒 Lock retrospective</button>}
      <button className="opt danger" disabled={!mod} onClick={() => confirm('Remove this board for everyone? This cannot be undone.') && call('removeRetro')}>🗑 Remove retrospective</button>
      {!canModerate && <p className="muted small">Only the facilitator can change these settings.</p>}

      {dialog === 'voting' && <VotingDialog ctx={ctx} onClose={() => setDialog(null)} />}
      {dialog === 'reorder' && <ReorderColumnsDialog ctx={ctx} onClose={() => setDialog(null)} />}
      {dialog === 'color' && <DefaultColorDialog ctx={ctx} onClose={() => setDialog(null)} />}
    </Panel>
  );
}

function DefaultColorDialog({ ctx, onClose }: { ctx: Ctx; onClose: () => void }) {
  const [c, setC] = useState<Color>(ctx.retro.participants[ctx.me]?.color ?? 'green');
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal small">
        <h2>Change default card color</h2>
        <div className="swatches big">{COLORS.map((x) => <button key={x} className={`swatch c-${x} ${x === c ? 'sel' : ''}`} title={x} onClick={() => setC(x)} />)}</div>
        <div className="modal-foot"><button className="link" onClick={onClose}>Cancel</button><button className="primary" onClick={() => { ctx.call('setMyColor', { color: c }); onClose(); }}>Save changes</button></div>
      </div>
    </div>
  );
}
