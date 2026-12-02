// Hide Node's "SQLite is experimental" notice so participants-facing output stays clean.
const emit = process.emitWarning;
process.emitWarning = ((warning: string | Error, ...rest: unknown[]) => {
  const msg = typeof warning === 'string' ? warning : warning?.message;
  if (msg && /SQLite is an experimental feature/.test(msg)) return;
  return (emit as (...a: unknown[]) => void).call(process, warning, ...rest);
}) as typeof process.emitWarning;
export {};
