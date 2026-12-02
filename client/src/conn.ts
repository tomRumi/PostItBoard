import { useEffect, useRef, useState, useCallback } from 'react';
import type { RetroView, ServerMessage } from '../../shared/types';

export function userId(): string {
  const KEY = 'postitonline.userId';
  try {
    let id = localStorage.getItem(KEY);
    if (!id) { id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(KEY, id); }
    return id;
  } catch {
    return (window as unknown as { __pid?: string }).__pid ??= Math.random().toString(36).slice(2);
  }
}

export type Status = 'connecting' | 'online' | 'offline' | 'notFound' | 'removed';
export type Call = (m: string, a?: Record<string, unknown>) => Promise<unknown>;

export function useRetro(retroId: string, onError: (msg: string) => void) {
  const [retro, setRetro] = useState<RetroView | null>(null);
  const [status, setStatus] = useState<Status>('connecting');
  const [clockOffset, setClockOffset] = useState(0);
  const ws = useRef<WebSocket | null>(null);
  const pending = useRef(new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>());
  const seq = useRef(0);
  const errRef = useRef(onError);
  errRef.current = onError;

  useEffect(() => {
    let stop = false;
    let retry: ReturnType<typeof setTimeout>;
    const connect = () => {
      const sock = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
      ws.current = sock;
      sock.onopen = () => sock.send(JSON.stringify({ t: 'join', retroId, userId: userId() }));
      sock.onmessage = (ev) => {
        const msg = JSON.parse(ev.data) as ServerMessage;
        if (msg.t === 'state') { setRetro(msg.retro); setStatus('online'); setClockOffset(msg.retro.serverNow - Date.now()); }
        else if (msg.t === 'result') {
          const p = pending.current.get(msg.id);
          pending.current.delete(msg.id);
          if (msg.ok) p?.resolve(msg.value); else { errRef.current(msg.error ?? 'Error'); p?.reject(new Error(msg.error)); }
        } else if (msg.t === 'notFound') { stop = true; setStatus('notFound'); }
        else if (msg.t === 'removed') { stop = true; setStatus('removed'); }
      };
      sock.onclose = () => {
        if (stop) return;
        setStatus('offline');
        retry = setTimeout(connect, 1500);
      };
    };
    connect();
    return () => { stop = true; clearTimeout(retry); ws.current?.close(); };
  }, [retroId]);

  const call: Call = useCallback((m, a = {}) => new Promise((resolve, reject) => {
    const sock = ws.current;
    if (!sock || sock.readyState !== WebSocket.OPEN) { errRef.current('Not connected, retrying…'); return reject(new Error('offline')); }
    const id = ++seq.current;
    pending.current.set(id, { resolve, reject });
    sock.send(JSON.stringify({ t: 'call', id, m, a }));
  }), []);

  return { retro, status, call, clockOffset };
}
