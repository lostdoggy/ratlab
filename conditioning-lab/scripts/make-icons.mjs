// Renders every icon the web, Electron and Capacitor builds need from assets/icon.svg.
// The SVG has two groups: #bg (the gradient) and #glyph (the white record line).
// Android adaptive icons want them as separate layers, so they are split here.
import sharp from 'sharp';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const svg = readFileSync(resolve(root, 'assets/icon.svg'), 'utf8');
const without = (id) => svg.replace(new RegExp(`<g id="${id}">[\\s\\S]*?</g>`), '');
const full = Buffer.from(svg);
const bgOnly = Buffer.from(without('glyph'));
const glyphOnly = Buffer.from(without('bg'));

const out = (p) => { mkdirSync(dirname(resolve(root, p)), { recursive: true }); return resolve(root, p); };
const png = (buf, size, path) => sharp(buf).resize(size, size).png().toFile(out(path));

// splash: gradient field with the glyph centred, 2732 square for @capacitor/assets
async function splash(path, dark) {
  const bg = dark ? '#1b2733' : '#e6edf6';
  const tile = await sharp(full).resize(560, 560).png().toBuffer();
  const rounded = Buffer.from(`<svg width="560" height="560"><rect width="560" height="560" rx="120" ry="120" fill="#fff"/></svg>`);
  const masked = await sharp(tile).composite([{ input: rounded, blend: 'dest-in' }]).png().toBuffer();
  await sharp({ create: { width: 2732, height: 2732, channels: 4, background: bg } })
    .composite([{ input: masked, gravity: 'centre' }]).png().toFile(out(path));
}

await Promise.all([
  // web / PWA
  png(full, 192, 'src/native/icons/icon-192.png'),
  png(full, 512, 'src/native/icons/icon-512.png'),
  png(full, 512, 'src/native/icons/icon-maskable-512.png'),
  png(full, 180, 'src/native/icons/apple-touch-icon.png'),
  png(full, 32, 'src/native/icons/favicon-32.png'),
  // electron-builder converts this one PNG into .icns and .ico itself
  png(full, 1024, 'build/icon.png'),
  // @capacitor/assets inputs
  png(full, 1024, 'assets/icon-only.png'),
  png(glyphOnly, 1024, 'assets/icon-foreground.png'),
  png(bgOnly, 1024, 'assets/icon-background.png'),
  splash('assets/splash.png', false),
  splash('assets/splash-dark.png', true),
]);
writeFileSync(out('assets/README.md'), `# Icon assets\n\nEdit \`icon.svg\` and run \`npm run icons\`. Everything else in this folder is generated.\n`);
console.log('icons written');
