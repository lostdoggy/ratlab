# Publishing checklist

One source, six destinations. Everything below assumes you are in `conditioning-lab/`
and have run `npm install` once.

| Destination | Builds with | Account needed | Cost |
|---|---|---|---|
| Web / PWA (any device, Chromebooks) | `npm run build` | GitHub (Pages) | free |
| iOS App Store (iPhone, iPad) | Capacitor + Xcode | Apple Developer Program | $99 / year |
| Mac App Store | Electron + Xcode tools | Apple Developer Program | same membership |
| Google Play (Android, Chromebooks) | Capacitor + Android Studio | Google Play Console | $25 once |
| Microsoft Store (Windows) | Electron (`.appx`) | Partner Center | $19 once |
| Direct download (Mac `.dmg`, Windows `.exe`, Linux `.AppImage`/`.deb`) | Electron | none (Apple notarization optional) | free |

A university department can hold the Apple and Google accounts as an organization. That takes a D-U-N-S number and a few weeks, so start it first.

## Before any store

- [ ] Choose the final bundle id in `app.config.json`, `capacitor.config.json`, `electron-builder.yml` and (after `cap add`) the native projects. Default is `edu.uaa.conditioninglab`. It cannot change after the first upload.
- [ ] Set the version: `npm run version:set 1.0.0`.
- [ ] Publish the privacy policy. The web workflow puts it at `<pages url>/privacy.html`; both Apple and Google require the URL.
- [ ] Screenshots: `npm run screenshots` writes store-sized PNGs to `store/screenshots/`. Take real device shots later if you want the device frame.
- [ ] Run `npm run check`. It must say `all checks passed`.

## iOS App Store

1. On a Mac with Xcode: `npm run cap:ios` (builds www, syncs, opens Xcode).
2. In Xcode: Signing & Capabilities, pick your team. Bundle id must match.
3. Product > Archive, then Distribute App > App Store Connect.
4. In App Store Connect: new app, Education category, age rating 4+, fill from `app-store-listing.md`.
5. App Privacy: select "Data Not Collected". It is true.
6. Review notes: say that it is an offline teaching simulator, that the animals are fictional and nothing is harmed, and that the "shock" is a labeled teaching abstraction. Reviewers read this.

Known review risk: Apple guideline 4.2 (minimum functionality) rejects apps that are "just a website". This one is an interactive simulator with its own data export and runs offline, which is the standard answer. If asked, point at Experiments 3 and 4 and the data export.

## Mac App Store

1. Download a Mac App Store provisioning profile for the bundle id and save it as `build/embedded.provisionprofile` (never commit it).
2. Replace `TEAMID` in `build/entitlements.mas.plist` with your Apple Team ID.
3. `npm run electron:mas` produces `release/*.pkg`.
4. Upload with Transporter (free, Mac App Store) or `xcrun altool`.

For a direct-download `.dmg` instead: `npm run electron:mac`, then set `notarize: true` in `electron-builder.yml` and provide `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`.

## Google Play

1. `npm run cap:android` opens Android Studio. Build > Generate Signed Bundle. Keep the keystore somewhere safe and backed up: lose it and you can never update the app.
2. Or let CI do it: add the four `ANDROID_*` secrets described in `.github/workflows/conditioning-lab-android.yml` and push a `v*` tag.
3. Play Console: new app, Education, free. Data safety form: "No data collected, no data shared". Content rating questionnaire: it is a reference/educational app with no user content.
4. Upload the `.aab` to Internal testing first, then promote.

## Microsoft Store

1. Partner Center > create app reservation. Copy Identity Name, Publisher (`CN=...`) and Publisher Display Name into the `appx:` block of `electron-builder.yml`.
2. `npm run electron:win` on a Windows machine (or the desktop workflow) produces `release/*.appx`.
3. Upload the `.appx` in Partner Center. No code-signing certificate is needed for Store submission; the Store signs it.

## Web / PWA

Push to `main`. The web workflow builds, tests, and deploys `www/` to GitHub Pages. Students can "Add to Home Screen" on iPad/Android or "Install" in Chrome, and it works offline after the first visit.

## Releasing an update

```
npm run version:set 1.1.0
git commit -am "Conditioning Lab 1.1.0"
git tag v1.1.0 && git push --tags
```
The tag triggers the Android, iOS and desktop workflows. Artifacts appear on the Actions run.
