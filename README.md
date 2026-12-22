# Tsugi

[![CI](https://github.com/danialfitri/tsugi/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/danialfitri/tsugi/actions/workflows/ci.yml)

**Tsugi** (次, "next") is a free, open-source, local-first maintenance app for cars and
motorcycles. It answers one question: **what is due next?** It also keeps a proper record of
what went into your vehicle, and helps you describe a problem clearly to a mechanic.

It is made with older cars in mind: for owners who want to keep an older vehicle running well,
understand what it needs, and avoid botched jobs, so it stays a dependable way to get around.

- **Private:** your data stays on your device. No account, no telemetry, no network calls.
- **Offline:** an installable web app (PWA) that works with no signal at all.
- **Yours:** plain, versioned JSON export and import.
- **Honest:** generic starting intervals that always point to your owner's manual, and a
  safety check that never claims your vehicle is safe.

> **Status: early (v0.1).** Not yet reviewed by a mechanic. Not yet tested on real phones:
> automated tests run in Chromium, Firefox and WebKit at phone, tablet and desktop sizes
> ([test report](docs/test-report.md)). Not hosted, and nothing is published to npm: run it
> locally as shown below. The code was written by Claude (Claude Code) to the maintainer's
> brief.

<p>
  <img src="docs/screenshots/02-due-list-dark-phone.png" alt="What's due next for a sample car, in dark mode on a phone" width="220">
  <img src="docs/screenshots/06-safety-check-dark-phone.png" alt="The safety check showing Stop now after a danger sign was ticked" width="220">
  <img src="docs/screenshots/05-register-dark-phone.png" alt="Fluids and parts register with an engine oil entry" width="220">
</p>
<p>
  <img src="docs/screenshots/03-due-list-light-desktop.png" alt="Vehicle page in light mode on a desktop screen" width="680">
</p>

## Try it on your computer

You need Node.js 26 and Git (see [docs/dev-setup.md](docs/dev-setup.md)). Then:

```sh
npm ci
npm run dev
```

Open <http://127.0.0.1:5173> in your browser. Add a vehicle, and Tsugi lists what is due next.

To try the production build (offline support and the strict security policy are only active
there):

```sh
npm run build
npm run preview
```

Then open <http://127.0.0.1:4173>.

## What it does

**Keep on top of maintenance**

- **Garage:** cars and motorcycles, with plate and VIN kept private by default.
- **What's due next:** every service item with a progress ring and a plain sentence, such as
  "Due in 1,200 km or by 12 Mar 2027, whichever comes first". Overdue items come first.
- **Log services and odometer readings**, adjust intervals to your owner's manual, or mark
  items as not needed.
- **Add past services** from a paper service book in one go.

**Keep a proper record**

- **Fluids & parts register:** brand, product, spec, amount, cost, who did it, and receipt
  photos. It warns about risky mix-ups, such as silicone and glycol brake fluid, and works out
  tyre age from the DOT date code.
- **Weekly check:** a two-minute walk-round of oil, coolant, tyres, lights, wipers and warning
  lights.
- **Issues:** what happens, when it happens, fault codes, what you tried, photos and a dated
  timeline.
- **Photos** are shrunk and stripped of location and camera data before they are stored. A
  real-browser test proves this.

**Understand your vehicle**

- **Learn:** 47 plain-language explainers for fluids, parts and warning lights.
- **Fault code lookup:** how any code is built, plus 218 common generic codes described in
  Tsugi's own words. Manufacturer-specific codes are never guessed.
- **Mechanic brief:** one page to print, save as PDF or copy as text. It covers the vehicle,
  symptoms, timeline, codes, recent service history, fluids, possibilities to investigate and
  questions to ask. Plate, VIN and names are hidden by default.

<p>
  <img src="docs/screenshots/08-mechanic-brief-light-phone.png" alt="A mechanic brief for a grinding noise when braking" width="220">
  <img src="docs/screenshots/09-learn-dark-phone.png" alt="The Learn tab with explainers and tools" width="220">
  <img src="docs/screenshots/04-settings-light-phone.png" alt="Settings in light mode" width="220">
</p>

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

   | Set                                | First-run result | "Stop now" phrases caught |
   | ---------------------------------- | ---------------- | ------------------------- |
   | Held-out set 1 (supplied)          | 18 of 25         | 8 of 14                   |
   | Held-out set 2 (my own)            | 13 of 20         | 5 of 12                   |
   | Held-out set 3 (supplied)          | 16 of 18         | 8 of 10                   |
   | Held-out set 4 (written by Claude) | 11 of 14         | 5 of 8                    |

   After fixes, all of those phrases pass, but only because the rules were then tuned against
   them. Details are in [docs/decisions.md](docs/decisions.md).

3. **No result means "safe to drive".** Below "stop now", Tsugi lists what would make it urgent,
   with a button back to the safety check.

4. Brakes, steering, airbags, fuel, high voltage, suspension and tyres get "have a professional
   inspect it", never do-it-yourself steps.

## Repository layout

| Path                 | What it is                                                        |
| -------------------- | ----------------------------------------------------------------- |
| `apps/web`           | The web app: React, Vite, Dexie (on-device storage), i18next.     |
| `packages/schema`    | `@tsugi/schema`: data shapes, validation and the export format.   |
| `packages/scheduler` | `@tsugi/scheduler`: works out when each service is due.           |
| `packages/knowledge` | `@tsugi/knowledge`: schedules, explainers, mix-ups (CC BY 4.0).   |
| `packages/dtc`       | `@tsugi/dtc`: fault-code anatomy and generic code descriptions.   |
| `packages/triage`    | `@tsugi/triage`: safety check, text rules and the mechanic brief. |
| `docs/`              | Architecture, decisions, guides and screenshots.                  |

See [docs/architecture.md](docs/architecture.md) for how it fits together.

## Checks

```sh
npm run check         # lint, types, format, data validation, triage evaluation, unit tests
npm run e2e           # end-to-end tests on the production build (phone and desktop sizes)
npm run eval:triage   # the triage evaluation table on its own
```

CI runs all of these on Linux, macOS and Windows, plus a secret scan of the full history.

## Contributing

Contributions are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and the guides in
[docs/contributing](docs/contributing/README.md). Everything must be original work: no copied
manuals, code lists or brand assets. See [ASSETS.md](ASSETS.md) for every asset and its
licence.

## Licence

Code: [Apache-2.0](LICENSE). Maintenance data (schedules and explainers):
[CC BY 4.0](packages/knowledge/data/LICENSE.md). See
[NOTICE](NOTICE) and [docs/decisions.md](docs/decisions.md).

Tsugi's code, tests and maintenance content were written by Claude (Claude Code), working to
the maintainer's brief; every commit credits it.

Tsugi is not a substitute for a qualified mechanic. If you are ever unsure whether it is safe
to drive, do not drive.
