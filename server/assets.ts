import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, extname } from 'node:path';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2',
};
export const contentType = (p: string) => TYPES[extname(p)] ?? 'application/octet-stream';

type Sea = { isSea(): boolean; getAsset(key: string): ArrayBuffer; getAssetKeys?(): string[] };

/** Client files come from the executable's embedded assets, or from dist/client during development. */
export function assetReader(devDir: string): (path: string) => Buffer | null {
  let sea: Sea | null = null;
  try { sea = createRequire(import.meta.url ?? __filename)('node:sea') as Sea; } catch { /* not available */ }
  if (sea?.isSea()) {
    return (p) => { try { return Buffer.from(sea!.getAsset('client' + p)); } catch { return null; } };
  }
  return (p) => {
    const f = join(devDir, p);
    return f.startsWith(devDir) && existsSync(f) ? readFileSync(f) : null;
  };
}
