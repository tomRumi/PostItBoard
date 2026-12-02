import { useMemo, useState } from 'react';
import type { Ctx } from './Board';
import type { RetroView } from '../../shared/types';
import { DEFAULT_EXPORT_OPTIONS, exportConfluence, exportMarkdown } from '../../shared/export';
import type { ExportFormat, ExportOptions } from '../../shared/export';

function Modal({ title, onClose, children, className = '' }: { title: string; onClose: () => void; children: React.ReactNode; className?: string }) {
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${className}`} role="dialog" aria-label={title}>
        <div className="modal-head"><h2>{title}</h2><button className="icon" onClick={onClose} title="Close">✕</button></div>
        {children}
      </div>
    </div>
  );
}

const LABELS: Record<keyof ExportOptions, string> = {
  creationDate: 'Add retrospective creation date', exportDate: 'Add export date', columnDescriptions: 'Show column descriptions',
  expandGroups: 'Expand groups', authorNames: 'Show author names', votes: 'Show votes',
};

export function ExportDialog({ retro, onClose }: { retro: RetroView; onClose: () => void }) {
  const [format, setFormat] = useState<ExportFormat>('markdown');
  const [opts, setOpts] = useState<ExportOptions>(DEFAULT_EXPORT_OPTIONS);
  const [copied, setCopied] = useState(false);
  const text = useMemo(() => (format === 'markdown' ? exportMarkdown : exportConfluence)(retro, opts), [retro, opts, format]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); } catch {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };
  const save = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const d = new Date(retro.createdAt).toISOString().slice(0, 10);
    a.download = `${(retro.name || 'retrospective').replace(/[^\w-]+/g, '_')}-${d}.${format === 'markdown' ? 'md' : 'txt'}`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <Modal title="Export retrospective" onClose={onClose} className="wide">
      <p>Choose a markdown format</p>
      <div className="formats">
        <label className={format === 'markdown' ? 'sel' : ''}><input type="radio" name="fmt" checked={format === 'markdown'} onChange={() => setFormat('markdown')} />Simple markdown</label>
        <label className={format === 'confluence' ? 'sel' : ''}><input type="radio" name="fmt" checked={format === 'confluence'} onChange={() => setFormat('confluence')} />Confluence Server</label>
      </div>
      <div className="export-body">
        <div className="export-opts">
          <h4>Export options</h4>
          {(Object.keys(LABELS) as (keyof ExportOptions)[]).map((k) => (
            <label key={k} className="toggle"><input type="checkbox" checked={opts[k]} onChange={(e) => setOpts({ ...opts, [k]: e.target.checked })} /><span />{LABELS[k]}</label>
          ))}
          {format === 'confluence' && <p className="muted small">Confluence wiki markup (Confluence Server). For Confluence Cloud, use Simple markdown.</p>}
        </div>
        <div className="export-preview"><h4>Preview</h4><pre>{text}</pre></div>
      </div>
      <div className="modal-foot"><button className="link" onClick={copy}>{copied ? 'Copied ✓' : 'Copy to clipboard'}</button><button className="primary" onClick={save}>Save as file</button></div>
    </Modal>
  );
}

export function ShareDialog({ onClose }: { onClose: () => void }) {
  const url = location.href;
  const [copied, setCopied] = useState(false);
  return (
    <Modal title="Share this board" onClose={onClose}>
      <p>Anyone with this link can join. No login needed.</p>
      <div className="share"><input readOnly value={url} onFocus={(e) => e.target.select()} />
        <button className="primary" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); } catch { /* select instead */ } }}>{copied ? 'Copied ✓' : 'Copy link'}</button>
      </div>
    </Modal>
  );
}

export function VotingDialog({ ctx, onClose }: { ctx: Ctx; onClose: () => void }) {
  const r = ctx.retro;
  const [hidden, setHidden] = useState(r.hiddenVoting);
  const [l, setL] = useState({ perRetro: r.voteLimits.perRetro ?? '', perColumn: r.voteLimits.perColumn ?? '', perCard: r.voteLimits.perCard ?? '' });
  const field = (k: keyof typeof l, label: string) => (
    <label className="row">{label}<input type="number" min={1} placeholder="No limit" value={l[k]} onChange={(e) => setL({ ...l, [k]: e.target.value })} /></label>
  );
  return (
    <Modal title="Configure voting" onClose={onClose}>
      <label className="toggle"><input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} /><span />Secret voting (nobody sees others' votes until you turn it off)</label>
      <h4>Vote limits per participant</h4>
      {field('perRetro', 'In the whole retrospective')}
      {field('perColumn', 'In a single column')}
      {field('perCard', 'On a single card')}
      <div className="modal-foot"><button className="link" onClick={onClose}>Cancel</button>
        <button className="primary" onClick={async () => { try { await ctx.call('configureVoting', { hiddenVoting: hidden, ...l }); onClose(); } catch { /* toast */ } }}>Save changes</button></div>
    </Modal>
  );
}

export function ReorderColumnsDialog({ ctx, onClose }: { ctx: Ctx; onClose: () => void }) {
  const [cols, setCols] = useState(() => [...ctx.retro.columns].sort((a, b) => a.position - b.position));
  const [drag, setDrag] = useState<number | null>(null);
  const move = (i: number, j: number) => { if (j < 0 || j >= cols.length) return; const c = [...cols]; const [x] = c.splice(i, 1); c.splice(j, 0, x); setCols(c); };
  return (
    <Modal title="Reorder columns" onClose={onClose}>
      <ol className="reorder">
        {cols.map((c, i) => (
          <li key={c.id} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag !== null) move(drag, i); setDrag(null); }}>
            <span className="grip">⠿</span><span className="cname">{c.name || `Column ${i + 1}`}</span>
            <button className="icon small" onClick={() => move(i, i - 1)} title="Move left">↑</button>
            <button className="icon small" onClick={() => move(i, i + 1)} title="Move right">↓</button>
          </li>
        ))}
      </ol>
      <div className="modal-foot"><button className="link" onClick={onClose}>Cancel</button>
        <button className="primary" onClick={async () => { try { await ctx.call('reorderColumns', { ids: cols.map((c) => c.id) }); onClose(); } catch { /* toast */ } }}>Save order</button></div>
    </Modal>
  );
}
