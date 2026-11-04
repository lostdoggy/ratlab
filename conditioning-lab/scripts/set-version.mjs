// Usage: npm run version:set 1.2.0
// Writes the version everywhere a store reads it: app.config.json, package.json,
// the Android build.gradle (versionName + an auto-incremented versionCode), and
// the iOS project (MARKETING_VERSION + CURRENT_PROJECT_VERSION).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const v = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(v || '')) { console.error('give a version like 1.2.0'); process.exit(1); }
const build = Math.floor(Date.now() / 60000); // minutes since epoch: always increases

const edit = (file, fn) => { const p = resolve(root, file); if (!existsSync(p)) return false; writeFileSync(p, fn(readFileSync(p, 'utf8'))); return true; };
edit('app.config.json', s => s.replace(/"version": "[^"]+"/, `"version": "${v}"`));
edit('package.json', s => s.replace(/"version": "[^"]+"/, `"version": "${v}"`));
const droid = edit('android/app/build.gradle', s => s.replace(/versionName "[^"]+"/, `versionName "${v}"`).replace(/versionCode \d+/, `versionCode ${build}`));
const ios = edit('ios/App/App.xcodeproj/project.pbxproj', s => s.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${v};`).replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${build};`));
console.log(`version ${v} (build ${build}) written${droid ? ', android' : ''}${ios ? ', ios' : ''}`);
