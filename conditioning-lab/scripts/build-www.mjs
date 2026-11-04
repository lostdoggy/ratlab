// Assembles www/ from the pristine lab page plus the native shell files.
// src/conditioning-lab.html is never edited by hand here: drop in a newer
// export of the lab and rebuild.
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(readFileSync(resolve(root, 'app.config.json'), 'utf8'));
const www = resolve(root, 'www');
mkdirSync(resolve(www, 'icons'), { recursive: true });

let html = readFileSync(resolve(root, 'src/conditioning-lab.html'), 'utf8');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const head = [
  `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">`,
  `<meta name="description" content="${esc(cfg.description)}">`,
  `<meta name="theme-color" content="${cfg.themeColor}">`,
  `<meta name="mobile-web-app-capable" content="yes">`,
  `<meta name="apple-mobile-web-app-capable" content="yes">`,
  `<meta name="apple-mobile-web-app-status-bar-style" content="default">`,
  `<meta name="apple-mobile-web-app-title" content="${esc(cfg.shortName)}">`,
  `<link rel="manifest" href="manifest.webmanifest">`,
  `<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">`,
  `<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">`,
  `<link rel="stylesheet" href="native.css">`,
].join('\n');

// 1. replace the viewport line with the shell's head block
const vp = /<meta name="viewport"[^>]*>/;
if (!vp.test(html)) throw new Error('viewport meta not found in src/conditioning-lab.html');
html = html.replace(vp, head);
// 2. stamp the version on <html> so the bridge and support emails can read it
html = html.replace(/<html lang="en">/, `<html lang="en" data-app-version="${cfg.version}">`);
// 3. bridge script goes last so the lab has finished wiring its own handlers
if (!/<\/body>/.test(html)) throw new Error('</body> not found');
html = html.replace(/<\/body>/, `<script src="native-bridge.js"></script>\n</body>`);
writeFileSync(resolve(www, 'index.html'), html);

const fill = (s) => s.replace(/__NAME__/g, cfg.name).replace(/__SHORT__/g, cfg.shortName)
  .replace(/__DESCRIPTION__/g, cfg.description).replace(/__BG__/g, cfg.backgroundColor)
  .replace(/__THEME__/g, cfg.themeColor).replace(/__VERSION__/g, cfg.version)
  .replace(/__EMAIL__/g, cfg.supportEmail).replace(/__DATE__/g, new Date().toISOString().slice(0, 10));
for (const f of ['manifest.webmanifest', 'sw.js', 'privacy.html']) {
  writeFileSync(resolve(www, f), fill(readFileSync(resolve(root, 'src/native', f), 'utf8')));
}
for (const f of ['native.css', 'native-bridge.js']) cpSync(resolve(root, 'src/native', f), resolve(www, f));
if (!existsSync(resolve(root, 'src/native/icons/icon-512.png'))) {
  console.error('icons missing: run `npm run icons` first'); process.exit(1);
}
cpSync(resolve(root, 'src/native/icons'), resolve(www, 'icons'), { recursive: true });
writeFileSync(resolve(www, 'version.json'), JSON.stringify({ name: cfg.name, version: cfg.version, built: new Date().toISOString() }, null, 2));
console.log(`www/ built for ${cfg.name} ${cfg.version}`);
