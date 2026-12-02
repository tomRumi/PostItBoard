import { useState } from 'react';
import { ThemeSwitch } from './theme';

export function Home() {
  const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/retros', { method: 'POST' });
      const { id } = await res.json();
      location.href = `/${id}`;
    } catch { setBusy(false); alert('Could not create a board. Is the server running?'); }
  };
  return (
    <main className="home">
      <ThemeSwitch />
      <h1>PostItBoard</h1>
      <p>Post-its on a whiteboard, online. Create a board, share the link, and everyone joins without logging in.</p>
      <button className="primary big" onClick={create} disabled={busy}>{busy ? 'Creating…' : 'Create a new board'}</button>
    </main>
  );
}
