# Nemo

An open-source browser prototype for a quieter, more private browsing space.
Built with Electron, React, and TypeScript. MIT licensed.

**Status: early prototype.** Tested locally on macOS. Not independently audited
and not suitable as a replacement for a hardened anonymity browser.

## Run locally

Use Node.js 24 LTS or later supported by the dependencies.

```sh
npm ci
npm start
```

Electron downloads its runtime on first use. The first launch requires a network
connection for that download. No API keys or accounts are needed.

```sh
npm test       # URL policy and temporary-session tests
npm run build  # Type checking and renderer build
npm run smoke  # Launch Electron and test against a local fixture website
```

The smoke test needs a graphical desktop and writes ignored screenshots to
`artifacts/`. It uses a local HTTP server, not real browsing profiles.

## Available now

- Open, select, and close tabs; navigate back, forward, reload, and stop loading.
- Address entry and DuckDuckGo search.
- Cmd/Ctrl+L to focus the address bar, +T for a tab, +W to close, +R to reload.
- One temporary, in-memory website session shared across tabs per window.
- New session closes all tabs, replaces the session, and clears the old site's
  storage and cache. Closing the app discards the temporary profile.
- Website renderers are sandboxed, context-isolated, and have no Node integration
  or access to the browser's privileged preload bridge.
- Camera, microphone, location, notifications, device permissions, and pop-ups
  are blocked in this prototype. Permission exceptions are not yet
  available; some websites will therefore have limited functionality.
- Top-level browsing allows only HTTP/HTTPS. Embedded credentials and custom
  protocols cannot be launched from the address bar.

## Privacy boundaries

Nemo does **not** hide your IP address or provide Tor, a VPN, fingerprint resistance,
tracker blocking, an ad blocker, password management, or cloud synchronization.
DuckDuckGo receives searches you submit; visited sites receive normal web
requests. Tabs share cookies within the current temporary session.

Temporary storage is not forensic erasure: operating-system swap, DNS caches,
network equipment, screenshots, and Electron/OS diagnostic metadata may remain.
This app does not promise that no disk writes ever occur. A compromised device
or malicious browser-engine exploit is outside this prototype's protections.

No analytics, crash-upload service, or application telemetry is configured by
Nemo. That is not a guarantee that Chromium or the operating system makes no
background network requests.

Electron security updates must be shipped promptly. Automatic updates, signed
installers, and notarization are not implemented. Do not distribute this build as
production-ready software.

## Project structure

- `electron/main.cjs`: sessions, native tab views, permissions, and trusted IPC.
- `electron/preload.cjs`: restricted bridge, exposed only to the local UI.
- `electron/policy.cjs`: address normalization and protocol rules.
- `src/`: browser UI and new-tab screen.
- `tests/`: policy tests and real Electron smoke tests.

The trusted browser UI is loaded locally; third-party pages use separate
`WebContentsView` instances with no preload script. We follow the
[Electron security guidance](https://www.electronjs.org/docs/latest/tutorial/security),
but following that guidance is not a security audit.

## ภาษาไทย

Nemo เป็นเบราว์เซอร์โอเพนซอร์สรุ่นทดลอง เปิดเว็บและสลับแท็บได้แล้ว
ใช้ข้อมูลเว็บไซต์ชั่วคราว ไม่สร้างประวัติการท่องเว็บถาวร มีปุ่ม New session
เพื่อล้างเซสชัน แต่ยังไม่ซ่อน IP และไม่ใช่ระบบปกปิดตัวตนสำหรับงานอ่อนไหว

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Use synthetic test data and never commit
personal profiles, browsing history, or secrets.

## License

[MIT](LICENSE) © 2026 duckfollow.


## Visual identity

Nemo uses a custom vector N-and-wave mark in `public/brand/`. Manrope Variable
and Noto Sans Thai Variable are bundled locally through Fontsource; the browser
UI makes no font requests to an external CDN. Font licenses are included in
`public/brand/font-licenses/`.

Interface icons use [Lucide](https://lucide.dev/) via `lucide-react` (ISC license).
They are bundled locally, with no external icon requests. The Nemo brand mark
remains a custom vector logo.


The top-right Sun/Moon button switches between Deep Ocean dark and light themes.
Only the theme preference is persisted in `nemo-settings.json` under Electron's
user-data directory; website sessions remain temporary. Websites may follow the
selected color scheme if they support the system color preference.


## Downloads

The toolbar download button opens a side panel. Downloads use the native Save
dialog to choose a location, then show progress and completion state. You can
cancel a running download, open a completed file, or reveal it in its folder.
Nothing opens automatically. Download file paths stay in the main process;
UI actions use generated download IDs, not client-supplied paths.

Download history is held in memory for the current window only. New session
cancels running downloads and clears the list; saved files remain on disk.
Closing the window cancels active downloads too.
