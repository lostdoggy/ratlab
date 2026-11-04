// Launches the packaged desktop app (after `npm run electron:pack`) and checks
// that it opens, identifies itself as the Electron shell, and that an export
// lands in the Downloads folder. On Linux CI run it under xvfb-run.
import { createRequire } from 'node:module';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { _electron } = require('playwright');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const bins = {
  linux: 'release/linux-unpacked/conditioning-lab',
  darwin: 'release/mac-universal/The Conditioning Lab.app/Contents/MacOS/The Conditioning Lab',
  win32: 'release/win-unpacked/The Conditioning Lab.exe',
};
const bin = resolve(root, bins[process.platform]);
if (!existsSync(bin)) { console.error('packaged app not found at ' + bin + '; run `npm run electron:pack`'); process.exit(1); }

let failures = 0;
const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) failures++; };
const marker = 'elicit_electron_test.csv';

const app = await _electron.launch({ executablePath: bin, args: process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : [] });
try {
  // wherever this OS keeps downloads (falls back to the home folder on a bare Linux box)
  const downloads = await app.evaluate(({ app }) => app.getPath('downloads'));
  try { rmSync(join(downloads, marker)); } catch {}
  const win = await app.firstWindow();
  await win.waitForLoadState('domcontentloaded');
  console.log('electron');
  ok((await win.title()).includes('Conditioning Lab'), 'window title');
  ok(await win.getAttribute('html', 'data-platform') === 'electron', 'platform detected as electron');
  ok((await win.locator('#speciesPick button').count()) === 6, 'lab rendered');
  await win.evaluate((name) => {
    const b = new Blob(['a,b\n1,2'], { type: 'text/csv' }), u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }, marker);
  let found = false;
  for (let i = 0; i < 40 && !found; i++) { await new Promise(r => setTimeout(r, 250)); found = existsSync(join(downloads, marker)); }
  ok(found, 'export saved to ' + join(downloads, marker));
  try { rmSync(join(downloads, marker)); } catch {}
} finally {
  await app.close();
}
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
