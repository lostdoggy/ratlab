// Desktop shell for macOS, Windows and Linux. Loads www/index.html from the
// app bundle and does exactly two native things: saves exported files to the
// Downloads folder (which is what the lab's own modal tells students to
// expect) and provides a minimal application menu.
const { app, BrowserWindow, Menu, shell, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const cfg = require('../app.config.json');
app.setName(cfg.name);

function uniquePath(dir, name) {
  fs.mkdirSync(dir, { recursive: true });   // a fresh machine may have no Downloads folder yet
  const ext = path.extname(name), base = path.basename(name, ext);
  let p = path.join(dir, name), i = 2;
  while (fs.existsSync(p)) p = path.join(dir, `${base} (${i++})${ext}`);
  return p;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1240, height: 860, minWidth: 720, minHeight: 600,
    title: cfg.name,
    backgroundColor: cfg.backgroundColor,
    autoHideMenuBar: process.platform !== 'darwin',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  win.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
  // the lab has no outbound links, but if one is ever added it opens in the browser, not in the app
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); } });
  return win;
}

app.whenReady().then(() => {
  // exported CSV / JSON: save straight to Downloads, no dialog, never overwrite
  session.defaultSession.on('will-download', (_e, item) => {
    item.setSavePath(uniquePath(app.getPath('downloads'), item.getFilename()));
    item.once('done', (_ev, state) => { if (state !== 'completed') console.error('export did not save:', state); });
  });

  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { label: 'File', submenu: [
      { label: 'Open Downloads Folder', click: () => shell.openPath(app.getPath('downloads')) },
      { type: 'separator' },
      isMac ? { role: 'close' } : { role: 'quit' },
    ] },
    { role: 'editMenu' },
    { label: 'View', submenu: [
      { role: 'reload' }, { type: 'separator' },
      { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' },
      { role: 'togglefullscreen' },
    ] },
    { role: 'windowMenu' },
    { role: 'help', submenu: [
      { label: `${cfg.name} ${cfg.version}`, enabled: false },
      { label: 'Privacy Policy', click: () => shell.openExternal(cfg.privacyUrl) },
    ] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));

  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
