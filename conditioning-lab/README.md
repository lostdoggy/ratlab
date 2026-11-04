# The Conditioning Lab, as an app

This folder turns the single-file web version of The Conditioning Lab (the respondent
conditioning simulator) into installable apps for every store, without touching the
science. The lab page itself is the only thing a student ever sees; everything else here
is scaffolding that carries it onto a phone, a tablet, a laptop, or a web address.

| You want | Run | You get |
|---|---|---|
| A web page that installs and works offline | `npm run build` | `www/` (deploy anywhere, or let the GitHub Pages workflow do it) |
| iPhone and iPad app | `npm run cap:ios` | Xcode project in `ios/` ready to archive |
| Android app | `npm run cap:android` | Android Studio project in `android/` ready to sign |
| Mac app | `npm run electron:mac` or `electron:mas` | `release/*.dmg` or a Mac App Store `.pkg` |
| Windows app | `npm run electron:win` | `release/*.exe` installer and a Store `.appx` |
| Linux app | `npm run electron:linux` | `release/*.AppImage` and `.deb` |

Store-by-store instructions, with what to click and what it costs, are in
[`store/PUBLISHING.md`](store/PUBLISHING.md). Listing copy is in `store/*-listing.md`.

## First time

```
cd conditioning-lab
npm install
npm run icons      # renders every icon and splash screen from assets/icon.svg
npm run build      # assembles www/
npm run check      # runs the lab in a real browser: web download, iOS share sheet, Android back button
npm run serve      # try it at http://localhost:4173/
```

## How it fits together

```
src/conditioning-lab.html   the lab, exactly as exported. Never hand-edited here.
src/native/                 the shell: native-bridge.js, native.css, manifest, service worker, privacy page
scripts/build-www.mjs       stitches the two into www/ and stamps the version
assets/icon.svg             the one icon source; npm run icons derives the rest
capacitor.config.json       iOS and Android (Capacitor)
electron/, electron-builder.yml, build/   macOS, Windows, Linux (Electron)
store/                      publishing checklist, listing copy, privacy summary, screenshots
app.config.json             name, bundle id, version, description, support email
```

`native-bridge.js` is the only code that knows it is inside an app. It does four things:
catches the lab's file export and routes it to the iOS/Android share sheet (a web view cannot
"download"), handles the Android back button, keeps the screen awake during a session, and
registers the offline cache for the web build. On the desktop, Electron saves exports straight
to the Downloads folder, which is what the lab's own export dialog already tells students.

## Updating the lab

Export the new HTML from wherever you edit it, save it over `src/conditioning-lab.html`,
then:

```
npm run build && npm run check
npm run version:set 1.1.0
```

`version:set` writes the version into `app.config.json`, `package.json`, the Android Gradle file,
and the Xcode project, and bumps the build numbers the stores require. Commit, tag `v1.1.0`,
push: the GitHub workflows in `.github/workflows/conditioning-lab-*.yml` build every platform.

## Platform notes

- **iOS**: `AppDelegate.swift` sets the audio session to playback so the metronome and buzzer
  are heard even with the ring/silent switch on. `Info.plist` declares no non-exempt encryption,
  which skips the export-compliance question on every upload. Requires a Mac with Xcode and
  CocoaPods (`sudo gem install cocoapods`) for `pod install`.
- **Android**: `minSdk 23`, `targetSdk 35`. Exports use the share sheet via a FileProvider that
  Capacitor already configures. Keep your signing keystore backed up; it cannot be regenerated.
- **Desktop**: the window is fully sandboxed (no Node in the page). Unsigned builds run fine
  locally. Signing and notarization are driven by the secrets listed in the desktop workflow.
- **Web/PWA**: the service worker caches the whole app on first load. Students on Chromebooks
  or iPads can "Add to Home Screen" and it keeps working with no network.

## Tests

- `npm run check`: Playwright drives the built page through a short Experiment 1 session and an
  export in three modes (plain browser, stand-in iOS bridge, stand-in Android bridge).
- `npm run check:electron`: launches the packaged desktop app and confirms an export is written
  to the Downloads folder. On a headless Linux box prefix with `xvfb-run -a`.
- `npm run screenshots`: writes store-sized screenshots to `store/screenshots/`.

Both tests need Playwright's Chromium: `npx playwright install chromium`.
