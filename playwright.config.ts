import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

const exe = process.platform === 'win32' ? 'dist\\postitonline.exe' : './dist/postitonline';
const localChromium = '/opt/pw-browsers/chromium';

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.e2e.ts',
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:3999',
    launchOptions: existsSync(localChromium) ? { executablePath: localChromium } : {},
  },
  webServer: {
    // Tests run against the single executable when it exists, otherwise against the bundled server.
    command: `${existsSync(exe) ? exe : 'node dist/server.cjs'} --port 3999 --data dist/e2e.db`,
    url: 'http://localhost:3999',
    reuseExistingServer: false,
  },
});
