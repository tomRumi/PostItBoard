import { useEffect, useMemo, useRef, useState } from 'react';
import { useRetro } from './conn';
import type { Call } from './conn';
import type { RetroView } from '../../shared/types';
import { ColumnView } from './Column';
import { Timer } from './Timer';
import { ParticipantsPanel, ActionPointsPanel, OptionsPanel, MyName } from './Panels';
import { ExportDialog, ShareDialog } from './Dialogs';
import { ThemeSwitch } from './theme';

export interface Toast { id: number; text: string; undo?: () => void }

export interface Ctx {
  retro: RetroView;
  call: Call;
  me: string;
  canModerate: boolean;
  locked: boolean;
  toast: (text: string, undo?: () => void) => void;
  /** This browser's choice to fold every private section down to a slim bar. */
  privateFolded: boolean;
  setPrivateFolded: (folded: boolean) => void;
}

type Panel = null | 'participants' | 'actions' | 'options';

export function Board({ retroId }: { retroId: string }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toast = (text: string, undo?: () => void) => {
    const id = Math.random();
    setToasts((t) => [...t, { id, text, undo }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), undo ? 6000 : 3500);
  };
  const { retro, status, call, clockOffset } = useRetro(retroId, (e) => toast(e));
  const [panel, setPanel] = useState<Panel>(null);
  const [dialog, setDialog] = useState<null | 'export' | 'share'>(null);
  const [singleColumn, setSingleColumn] = useState(false);
  const [activeCol, setActiveCol] = useState(0);
  const [editingName, setEditingName] = useState(false);
  const [privateFolded, setPrivateFolded] = usePrivateFolded(retroId);

  useEffect(() => { document.title = retro?.name ? `${retro.name} · PostItBoard` : 'PostItBoard'; }, [retro?.name]);

  const columns = useMemo(() => (retro ? [...retro.columns].sort((a, b) => a.position - b.position) : []), [retro]);

  if (status === 'notFound') return <Message title="Board not found" text="This board does not exist or was removed." />;
  if (status === 'removed') return <Message title="Board removed" text="The facilitator removed this board." />;
  if (!retro) return <Message title="Connecting…" text="" />;

  const me = retro.me;
  const canModerate = !retro.moderationManagersOnly || retro.managers.length === 0 || retro.managers.includes(me);
  const ctx: Ctx = { retro, call, me, canModerate, locked: retro.locked, toast, privateFolded, setPrivateFolded };
  const shown = singleColumn ? columns.slice(Math.min(activeCol, columns.length - 1), Math.min(activeCol, columns.length - 1) + 1) : columns;
  const online = Object.values(retro.participants).filter((p) => p.online).length;
  const toggle = (p: Panel) => setPanel((cur) => (cur === p ? null : p));

  return (
    <div className="board">
      <header className="topbar">
        <div className="title">
          {editingName && canModerate && !retro.locked ? (
            <input autoFocus className="retro-name" defaultValue={retro.name} maxLength={120} placeholder="Untitled board"
              onBlur={(e) => { call('setName', { name: e.target.value }); setEditingName(false); }}
              onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditingName(false); }} />
          ) : (
            <h1 className={retro.name ? '' : 'muted'} onClick={() => setEditingName(true)} title="Click to rename">{retro.name || 'Untitled board'}</h1>
          )}
          {retro.locked && <span className="badge">🔒 Locked</span>}
          {status === 'offline' && <span className="badge warn">Reconnecting…</span>}
        </div>
        <Timer ctx={ctx} clockOffset={clockOffset} />
        <div className="brand"><ThemeSwitch />PostItBoard</div>
      </header>
      <nav className="toolbar">
        <MyName ctx={ctx} />
        <button className={panel === 'participants' ? 'active' : ''} onClick={() => toggle('participants')}>👥 Participants <span className="count">{online}</span></button>
        <button className={panel === 'actions' ? 'active' : ''} onClick={() => toggle('actions')}>✔ Action points <span className="count">{retro.actionPoints.length}</span></button>
        <button onClick={() => setDialog('export')}>⬇ Export</button>
        <button onClick={() => setDialog('share')}>🔗 Share</button>
        <button className={panel === 'options' ? 'active' : ''} onClick={() => toggle('options')}>⚙ Options</button>
        <button onClick={() => setPrivateFolded(!privateFolded)}>
          {privateFolded ? '▸ Show private' : '▾ Hide private'}
        </button>
        {retro.readinessAsked && (
          <button className={retro.readyUsers.includes(me) ? 'ready on' : 'ready'} onClick={() => call('toggleReady')}>
            {retro.readyUsers.includes(me) ? "✋ I'm ready" : '✋ Mark me ready'} ({retro.readyUsers.length}/{online})
          </button>
        )}
      </nav>

      {singleColumn && columns.length > 1 && (
        <div className="col-tabs">
          {columns.map((c, i) => <button key={c.id} className={i === activeCol ? 'active' : ''} onClick={() => setActiveCol(i)}>{c.name || `Column ${i + 1}`}</button>)}
        </div>
      )}

      <div className="body">
        <main className={`columns ${singleColumn ? 'single' : ''}`}>
          {shown.map((c) => <ColumnView key={c.id} ctx={ctx} column={c} />)}
          {!singleColumn && canModerate && !retro.locked && (
            <button className="new-column" onClick={() => call('createColumn')}>＋ Create a new column</button>
          )}
        </main>
        {panel === 'participants' && <ParticipantsPanel ctx={ctx} onClose={() => setPanel(null)} />}
        {panel === 'actions' && <ActionPointsPanel ctx={ctx} onClose={() => setPanel(null)} />}
        {panel === 'options' && <OptionsPanel ctx={ctx} onClose={() => setPanel(null)} singleColumn={singleColumn} setSingleColumn={setSingleColumn} />}
      </div>

      {dialog === 'export' && <ExportDialog retro={retro} onClose={() => setDialog(null)} />}
      {dialog === 'share' && <ShareDialog onClose={() => setDialog(null)} />}

      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.text}
            {t.undo && <button onClick={() => { t.undo!(); setToasts((x) => x.filter((y) => y.id !== t.id)); }}>Undo</button>}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Folded private sections, remembered per board in this browser only. */
function usePrivateFolded(retroId: string): [boolean, (folded: boolean) => void] {
  const key = `postitboard.privateFolded.${retroId}`;
  const [folded, setFolded] = useState(() => { try { return localStorage.getItem(key) === '1'; } catch { return false; } });
  const set = (f: boolean) => {
    setFolded(f);
    try { if (f) localStorage.setItem(key, '1'); else localStorage.removeItem(key); } catch { /* storage unavailable: keep it for this visit */ }
  };
  return [folded, set];
}

function Message({ title, text }: { title: string; text: string }) {
  return <main className="home"><h1>{title}</h1><p>{text}</p>{title !== 'Connecting…' && <a className="primary big" href="/">Create a new board</a>}</main>;
}

export function useOutsideClick(onOutside: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onOutside(); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [onOutside]);
  return ref;
}
