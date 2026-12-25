# TaskFlow Pro

A dark-themed personal productivity desktop app (Electron + React + Vite) with an always-on-top, compact **Tasks & Habits widget**.

## Features

- **Always-on-top desktop widget** — floating Tasks & Habits panel with a pinned date strip (today in the exact middle), full month calendar, quick add, section collapse, and minimize-to-edge box.
- **Widgets settings page** in the full app — turn the widget on/off, control startup behavior, and choose the dock side (Left/Right).
- **Full app** — Dashboard, Tasks, Projects, Habits, Calendar, Widgets, Settings, focus timer, rich-text notes, and optional Firebase auth / Firestore sync.

## Run locally

```bash
npm install
npm run dev          # Vite dev server (web preview)
npm run electron:start   # Launch the Electron desktop app
```

## Build Windows app

```bash
npm run dist:win
```

The packaged installer goes into `release-installer/`.

## Notes

- Firebase config in `src/firebase.js` uses demo placeholder values by default. Supply your own via `.env` (`VITE_FIREBASE_*`) or in the app's Settings; do not commit real keys.
- Widget preferences are stored in `%APPDATA%\taskflow-pro\widget-prefs.json`.
