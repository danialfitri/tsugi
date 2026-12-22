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

## Something wrong? How triage works, and its limits

Tsugi is not a mechanic and cannot inspect your vehicle. When something seems wrong:

1. **Safety check first.** Before any result, you tick any danger sign that is happening now:
   - brakes weak, soft or not stopping the car
   - steering heavy, loose or not responding
   - smoke, flames or a burning smell
   - fuel smell or leak
   - temperature in the red, or steam
   - a red oil-pressure or brake light, or any high-voltage warning
   - the engine cutting out or losing power while driving
   - a wheel or tyre that is loose, bulging or damaged

   You can also tick "None of these" or "Not sure". **Any danger sign means stop now**, whatever
   else you type. "Not sure" is never below "get checked soon". The same check is used by the
   symptom checker, new and saved issues, the weekly check and the mechanic brief.

2. **Your description is a backup only.** Simple word matching can only make the result _more_
   urgent, never less, and it misses things. On phrases it had never seen, its first runs caught
   only some of the "stop now" cases:

   | Set                       | First-run result | "Stop now" phrases caught |
   | ------------------------- | ---------------- | ------------------------- |
   | Held-out set 1 (supplied) | 18 of 25         | 8 of 14                   |
   | Held-out set 2 (my own)   | 13 of 20         | 5 of 12                   |
   | Held-out set 3 (supplied) | 16 of 18         | 8 of 10                   |

   After fixes, all of those phrases pass, but only because the rules were then tuned against
   them. Details are in [docs/decisions.md](docs/decisions.md).

3. **No result means "safe to drive".** Below "stop now", Tsugi lists what would make it urgent,
   with a button back to the safety check.

4. Brakes, steering, airbags, fuel, high voltage, suspension and tyres get "have a professional
   inspect it", never do-it-yourself steps.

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
