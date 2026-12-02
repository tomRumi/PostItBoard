// Builds the client (Vite) and bundles the server (esbuild) into dist/.
import { build } from 'esbuild';
import { execSync } from 'node:child_process';

execSync('npx vite build', { stdio: 'inherit' });
await build({
  entryPoints: ['server/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  outfile: 'dist/server.cjs',
  logLevel: 'info',
  define: { 'import.meta.url': 'undefined' },
});
