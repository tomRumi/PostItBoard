// Packs dist/server.cjs + dist/client into ONE executable using Node.js Single Executable Applications.
// Run `pnpm build` first. Produces dist/postitonline (or dist/postitonline.exe on Windows) for the current OS.
// Docs: https://nodejs.org/docs/latest-v22.x/api/single-executable-applications.html
import { execFileSync } from 'node:child_process';
import { copyFileSync, readdirSync, statSync, writeFileSync, chmodSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createRequire } from 'node:module';

const isWin = process.platform === 'win32';
const isMac = process.platform === 'darwin';
const out = join('dist', isWin ? 'postitonline.exe' : 'postitonline');

if (!existsSync('dist/server.cjs') || !existsSync('dist/client/index.html')) {
  console.error('Run `pnpm build` first.');
  process.exit(1);
}

const assets = {};
const walk = (dir) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else assets['client/' + relative('dist/client', p).split('\\').join('/')] = p;
  }
};
walk('dist/client');

writeFileSync('dist/sea-config.json', JSON.stringify({
  main: 'dist/server.cjs',
  output: 'dist/sea-prep.blob',
  disableExperimentalSEAWarning: true,
  useCodeCache: false,
  assets,
}, null, 2));

const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit' });
run(process.execPath, ['--experimental-sea-config', 'dist/sea-config.json']);
copyFileSync(process.execPath, out);
if (!isWin) chmodSync(out, 0o755);
if (isMac) run('codesign', ['--remove-signature', out]);
// Run postject's CLI through node: spawning a .cmd shim needs a shell on Windows (EINVAL otherwise).
const postject = createRequire(import.meta.url).resolve('postject/dist/cli.js');
run(process.execPath, [postject, out, 'NODE_SEA_BLOB', 'dist/sea-prep.blob', '--sentinel-fuse', 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2', ...(isMac ? ['--macho-segment-name', 'NODE_SEA'] : [])]);
if (isMac) run('codesign', ['--sign', '-', out]);
console.log(`\nBuilt ${out} (${(statSync(out).size / 1e6).toFixed(0)} MB) with ${Object.keys(assets).length} embedded client files.`);
