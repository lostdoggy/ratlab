/* =========================================================
   NATIVE BRIDGE
   The lab itself (src/conditioning-lab.html) is a plain web page and knows
   nothing about app stores. This file is appended at build time and adapts
   the page to whichever shell it is running in:

     web       ordinary browser or installed PWA
     electron  macOS, Windows, Linux desktop app
     ios       Capacitor app in a WKWebView
     android   Capacitor app in a WebView

   It never changes the science. It only handles the four things a web view
   cannot do on its own: saving an exported file, the Android back button,
   keeping the screen on during a session, and registering the offline cache.
   ========================================================= */
(function () {
  'use strict';

  var cap = window.Capacitor;
  var isNative = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  var isElectron = /\bElectron\//.test(navigator.userAgent);
  var platform = isNative ? cap.getPlatform() : isElectron ? 'electron' : 'web';
  document.documentElement.setAttribute('data-platform', platform);

  function plugin(name) {
    try {
      if (cap && typeof cap.registerPlugin === 'function') return cap.registerPlugin(name);
      if (cap && cap.Plugins) return cap.Plugins[name];
    } catch (e) { /* plugin not installed on this platform */ }
    return null;
  }

  /* ---------- 1. exported files on iOS and Android ----------
     The lab exports by creating a blob URL and clicking an <a download>.
     That is a no-op inside a mobile web view, so catch the click first,
     write the blob to the app cache and hand it to the system share sheet.
     From there a student can save to Files, AirDrop it, or attach it to an
     email to their instructor. */
  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(String(r.result).split(',')[1]); };
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }
  function saveAndShare(name, blob) {
    var Filesystem = plugin('Filesystem'), Share = plugin('Share');
    if (!Filesystem || !Share) return Promise.reject(new Error('Filesystem/Share plugins missing'));
    return blobToBase64(blob)
      .then(function (data) {
        return Filesystem.writeFile({ path: name, data: data, directory: 'CACHE' });
      })
      .then(function (res) {
        return Share.share({ title: name, dialogTitle: 'Save or send ' + name, files: [res.uri] });
      })
      .catch(function (err) {
        /* "Share canceled" is the student closing the sheet, not an error */
        if (!/cancel/i.test(String(err && err.message))) console.warn('export failed', err);
      });
  }
  function nativeExportNote(name) {
    var el = document.getElementById('modalDl');
    if (!el) return;
    el.innerHTML = 'The share sheet lets you save <b>' + name + '</b> to your files or send it to your instructor. ' +
      'If it did not open, press <b>Download the file again</b>, or <b>Copy all to clipboard</b> and paste into a spreadsheet.';
  }
  if (isNative) {
    document.addEventListener('click', function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('a[download]') : null;
      if (!a || !/^blob:/.test(a.href)) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      var name = a.getAttribute('download') || 'export.txt';
      /* the lab sets the modal text right after this click returns, so wait a tick to overwrite it */
      setTimeout(function () { nativeExportNote(name); }, 0);
      fetch(a.href).then(function (r) { return r.blob(); }).then(function (b) { return saveAndShare(name, b); });
    }, true);
  }

  /* ---------- 2. Android back button ----------
     Close an open export dialog, else go back to the experiment list,
     else leave the app. Mirrors what a student expects from the button. */
  if (platform === 'android') {
    var App = plugin('App');
    if (App && App.addListener) {
      App.addListener('backButton', function () {
        var modal = document.querySelector('.modal.show');
        if (modal) { modal.classList.remove('show'); return; }
        var home = document.getElementById('home');
        if (home && home.style.display === 'none') {
          var btn = document.getElementById('homeBtn');
          if (btn) btn.click();
          return;
        }
        App.exitApp();
      });
    }
  }

  /* ---------- 3. keep the screen on while a session is running ----------
     Trials are watched, not clicked through, so a phone must not dim halfway
     through a measurement trial. Best effort; silently does nothing where the
     Wake Lock API is unavailable. */
  var wakeLock = null;
  function requestWake() {
    if (!('wakeLock' in navigator) || wakeLock) return;
    navigator.wakeLock.request('screen').then(function (l) {
      wakeLock = l;
      l.addEventListener('release', function () { wakeLock = null; });
    }).catch(function () { /* denied or unsupported */ });
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('.runbtn, .tally') : null;
    if (t) requestWake();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && wakeLock === null) {
      /* re-acquire only if a session appears to be in progress */
      var phase = document.getElementById('tPhase');
      if (phase && !/ready|design|complete/.test(phase.textContent)) requestWake();
    }
  });

  /* ---------- 4. offline cache for the web build ----------
     Only on http(s): native shells and Electron already ship the files. */
  if (platform === 'web' && 'serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* fine without it */ });
    });
  }

  window.ConditioningLabShell = { platform: platform, version: document.documentElement.getAttribute('data-app-version') || '' };
})();
