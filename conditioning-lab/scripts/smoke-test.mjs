// End-to-end check of the built www/ in a real browser.
//   1. web:     the page loads, a short Experiment 1 session runs, and Export CSV
//               produces a real file download.
//   2. ios:     with a stand-in Capacitor bridge, the same export is caught and
//               routed to Filesystem.writeFile + Share.share instead.
//   3. android: the hardware back button returns to the experiment list.
// Needs Playwright with Chromium available (npx playwright install chromium).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if (!existsSync(resolve(root, 'www/index.html'))) { console.error('run `npm run build` first'); process.exit(1); }

const PORT = 4188;
const server = spawn(process.execPath, [resolve(root, 'scripts/serve.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 600));
const url = `http://localhost:${PORT}/`;

const fakeCapacitor = (platform) => `
  window.__calls = { writeFile: [], share: [], exit: 0 };
  window.__backHandler = null;
  const plugins = {
    Filesystem: { writeFile: async (o) => { window.__calls.writeFile.push(o); return { uri: 'file:///cache/' + o.path }; } },
    Share: { share: async (o) => { window.__calls.share.push(o); return {}; } },
    App: { addListener: (ev, fn) => { if (ev === 'backButton') window.__backHandler = fn; return { remove(){} }; }, exitApp: () => { window.__calls.exit++; } },
  };
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => '${platform}', registerPlugin: (n) => plugins[n], Plugins: plugins };
`;

let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '  ok   ' : '  FAIL ') + msg); if (!cond) failures++; };

const browser = await chromium.launch();
try {
  // ---- 1. web ----
  {
    const page = await browser.newPage({ acceptDownloads: true });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    console.log('web');
    ok((await page.title()).includes('Conditioning Lab'), 'title');
    ok(await page.getAttribute('html', 'data-platform') === 'web', 'platform detected as web');
    ok((await page.locator('#speciesPick button').count()) === 6, 'six species in the picker');
    await page.click('#goResp');
    ok(await page.isVisible('#modResp'), 'Elicit module opens');
    // shortest possible Experiment 1: 5 acquisition trials, 0 extinction, 1 subject
    for (const [id, v] of [['#c_acq', '5'], ['#c_ext', '0'], ['#c_subj', '1']]) {
      await page.locator(id).evaluate((el, val) => { el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
    }
    await page.click('#bRun');                 // start session
    await page.click('#bSkip');                // fast-forward through the observation trials
    await page.waitForFunction(() => { const b = document.querySelector('#bRun'); return b && !b.disabled && /measurement/.test(b.textContent); }, null, { timeout: 30000 });
    await page.click('#bRun');                 // run measurement trial 5 and count its drops
    await page.waitForSelector('#bRec', { timeout: 60000 });
    await page.click('#bRec');
    await page.waitForFunction(() => document.querySelector('#tPhase').textContent === 'complete', null, { timeout: 15000 });
    ok(true, 'Experiment 1 session completes');
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.click('#eCsv')]);
    ok(/^elicit_acq_\d{4}-\d{2}-\d{2}\.csv$/.test(dl.suggestedFilename()), 'CSV download fires: ' + dl.suggestedFilename());
    ok(await page.isVisible('#modal.show'), 'export modal shows');
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await page.close();
  }
  // ---- 2. ios ----
  {
    const page = await browser.newPage();
    await page.addInitScript(fakeCapacitor('ios'));
    await page.goto(url);
    console.log('ios (stand-in bridge)');
    ok(await page.getAttribute('html', 'data-platform') === 'ios', 'platform detected as ios');
    await page.click('#goResp');
    // replay exactly what the lab's download() does
    await page.evaluate(() => {
      const b = new Blob(['a,b\n1,2'], { type: 'text/csv' }), u = URL.createObjectURL(b), a = document.createElement('a');
      a.href = u; a.download = 'elicit_test.csv'; document.body.appendChild(a); a.click(); a.remove();
    });
    await page.waitForFunction(() => window.__calls.share.length === 1, null, { timeout: 5000 });
    const calls = await page.evaluate(() => window.__calls);
    ok(calls.writeFile.length === 1 && calls.writeFile[0].path === 'elicit_test.csv' && calls.writeFile[0].directory === 'CACHE', 'blob written to the app cache');
    ok(calls.share[0].files[0] === 'file:///cache/elicit_test.csv', 'share sheet given the saved file');
    ok((await page.textContent('#modalDl')).includes('share sheet'), 'modal text explains the share sheet');
    await page.close();
  }
  // ---- 3. android ----
  {
    const page = await browser.newPage();
    await page.addInitScript(fakeCapacitor('android'));
    await page.goto(url);
    console.log('android (stand-in bridge)');
    ok(await page.evaluate(() => typeof window.__backHandler === 'function'), 'back button listener registered');
    await page.click('#goResp');
    await page.evaluate(() => window.__backHandler());
    ok(await page.isVisible('#home') && !(await page.isVisible('#modResp')), 'back button returns to the experiment list');
    await page.evaluate(() => window.__backHandler());
    ok(await page.evaluate(() => window.__calls.exit) === 1, 'back button on the list exits the app');
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
