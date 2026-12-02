import { useEffect, useRef, useState } from 'react';
import type { Ctx } from './Board';

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export function parseTime(v: string): number | null {
  const t = v.trim();
  const m = /^(\d{1,3})(?::(\d{1,2}))?$/.exec(t);
  if (!m) return null;
  const sec = m[2] === undefined ? 0 : Number(m[2]);
  return sec < 60 ? Number(m[1]) * 60 + sec : null;
}

function beep() {
  try {
    const ac = new AudioContext();
    [0, 0.35, 0.7].forEach((d) => {
      const o = ac.createOscillator(); const g = ac.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(0.2, ac.currentTime + d); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d + 0.3);
      o.start(ac.currentTime + d); o.stop(ac.currentTime + d + 0.3);
    });
  } catch { /* no audio */ }
}

export function Timer({ ctx, clockOffset }: { ctx: Ctx; clockOffset: number }) {
  const t = ctx.retro.timer;
  const [, force] = useState(0);
  const [editing, setEditing] = useState(false);
  const wasRunning = useRef(t.running);
  useEffect(() => {
    if (!t.running) return;
    const i = setInterval(() => force((n) => n + 1), 250);
    return () => clearInterval(i);
  }, [t.running]);
  useEffect(() => {
    if (wasRunning.current && !t.running && t.secondsToGo === 0) beep();
    wasRunning.current = t.running;
  }, [t.running, t.secondsToGo]);

  const left = t.running && t.endsAt ? Math.max(0, Math.ceil((t.endsAt - (Date.now() + clockOffset)) / 1000)) : t.secondsToGo;
  const can = ctx.canModerate && !ctx.locked;
  return (
    <div className={`timer ${t.running ? 'running' : ''} ${left === 0 ? 'done' : ''}`}>
      {editing ? (
        <input autoFocus className="time-input" defaultValue={fmt(left)} placeholder="m:ss"
          onBlur={(e) => { const s = parseTime(e.target.value); if (s !== null) ctx.call('setTimer', { seconds: s }); else ctx.toast('Type a time like 3:45'); setEditing(false); }}
          onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditing(false); }} />
      ) : (
        <button className="time" disabled={!can || t.running} title="Click to change, e.g. type 3:45" onClick={() => setEditing(true)}>{fmt(left)}</button>
      )}
      {can && (t.running
        ? <button className="icon" title="Pause" onClick={() => ctx.call('pauseTimer')}>⏸</button>
        : <button className="icon play" title="Start" onClick={() => ctx.call('startTimer')}>▶</button>)}
      {can && <button className="icon" title="Reset" onClick={() => ctx.call('resetTimer')}>↺</button>}
    </div>
  );
}
