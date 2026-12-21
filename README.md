# Tsugi

**Tsugi** (次, "next") is a free, open-source, local-first car and motorcycle maintenance tracker.
It answers one question: **what is due next?**

- Works offline as an installable web app (PWA).
- Your data stays on your device. No account, no telemetry, no network calls.
- Plain, versioned export so your records are always yours.

> Status: early development. Runs locally; not published anywhere yet.

<p>
  <img src="docs/screenshots/01-garage-dark-phone.png" alt="Garage screen in dark mode on a phone" width="240">
  <img src="docs/screenshots/04-settings-light-phone.png" alt="Settings screen in light mode on a phone" width="240">
</p>

## Try it on your computer

You need Node.js 26 and Git (see [docs/dev-setup.md](docs/dev-setup.md)). Then:

```sh
npm ci
npm run dev
```

Open <http://127.0.0.1:5173> in your browser. Add a vehicle, and Tsugi lists what is due next.

## What it does today

- **Garage:** add, edit and delete cars and motorcycles.
- **What's due next:** every service item with a progress ring and a plain sentence, such as
  "Due in 1,200 km or by 12 Mar 2027, whichever comes first". Overdue items come first.
- **Log services and odometer readings.** Mark items as not needed, or change their intervals to
  match your owner's manual.
- **Settings:** distance unit, currency, export and import (plate and VIN left out unless you
  choose), and a safety note.

Starting intervals are generic. Always check your owner's manual.

## Repository layout

| Path                 | What it is                                                    |
| -------------------- | ------------------------------------------------------------- |
| `apps/web`           | The web app: React, Vite, Dexie (on-device storage), i18next. |
| `packages/schema`    | `@tsugi/schema`: data shapes and validation.                  |
| `packages/scheduler` | `@tsugi/scheduler`: works out when each service is due.       |
| `packages/knowledge` | `@tsugi/knowledge`: generic starting schedules (CC BY 4.0).   |
| `docs/`              | Decisions, developer setup and screenshots.                   |

## Checks

```sh
npm run check   # lint, type-check, format, data validation and unit/component tests
npm run e2e     # three end-to-end tests in a real browser
```

## Licence

Code: [Apache-2.0](LICENSE). Maintenance data (service intervals and similar): CC BY 4.0.
See [docs/decisions.md](docs/decisions.md).
