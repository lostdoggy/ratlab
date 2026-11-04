// Store screenshots at the sizes each store asks for, taken from the web build.
//   npm run build && npm run screenshots
// Output: store/screenshots/<device>/NN-name.png
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4189;
const server = spawn(process.execPath, [resolve(root, 'scripts/serve.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 600));
const url = `http://localhost:${PORT}/`;

// viewport in CSS px × scale = the pixel size the store wants
const devices = {
  'iphone-6.7in-1290x2796': { width: 430, height: 932, scale: 3, mobile: true },
  'ipad-12.9in-2048x2732':  { width: 1024, height: 1366, scale: 2, mobile: true },
  'android-phone-1080x2400': { width: 360, height: 800, scale: 3, mobile: true },
  'android-tablet-1600x2560': { width: 800, height: 1280, scale: 2, mobile: true },
  'desktop-2560x1600':      { width: 1280, height: 800, scale: 2, mobile: false },
};
// each shot: a name and the clicks that get there
const shots = [
  ['01-home', async () => {}],
  ['02-acquisition', async (p) => { await p.click('#goResp'); }],
  ['03-taste-aversion', async (p) => { await p.click('#goResp'); await p.click('.tab[data-exp="cta"]'); }],
  ['04-emotional-response', async (p) => { await p.click('#goResp'); await p.click('.tab[data-exp="cer"]'); await p.click('#bRun'); await p.waitForTimeout(2500); }],
  ['05-blocking', async (p) => { await p.click('#goResp'); await p.click('.tab[data-exp="blocking"]'); }],
];

const browser = await chromium.launch();
for (const [dev, d] of Object.entries(devices)) {
  const dir = resolve(root, 'store/screenshots', dev); mkdirSync(dir, { recursive: true });
  for (const [name, go] of shots) {
    const ctx = await browser.newContext({ viewport: { width: d.width, height: d.height }, deviceScaleFactor: d.scale, isMobile: d.mobile, hasTouch: d.mobile });
    const page = await ctx.newPage();
    await page.goto(url); await page.waitForTimeout(400);
    await go(page); await page.waitForTimeout(300);
    await page.screenshot({ path: resolve(dir, `${name}.png`) });
    await ctx.close();
  }
  console.log(`${dev}: ${shots.length} screenshots`);
}
await browser.close();
server.kill();
