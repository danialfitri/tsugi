# Decision log

Short records of decisions and why they were made. Newest last.

## 2026-12-21 — Name: Tsugi

Tsugi (次) is Japanese for "next". The app's main job is to show what maintenance is due next.
Short, easy to say, and not tied to an existing car brand.

## 2026-12-21 — Licences: Apache-2.0 for code, CC BY 4.0 for data

Apache-2.0 is permissive and includes an explicit patent grant. Maintenance data (generic
service intervals, fluid specs entered as defaults) is published under CC BY 4.0 so others can
reuse it with credit.

## 2026-12-21 — Runtime: Node 26 LTS

Node 26 is the current LTS line and is already installed on the development machine.
`.nvmrc` pins major version 26; `engines` requires `>=26`.

## 2026-12-21 — Stack: TypeScript, React, Vite, Dexie, Zod

- **TypeScript** (strict) for safety.
- **React + Vite** for the PWA (added in a later milestone).
- **Dexie** (IndexedDB) for on-device storage (later milestone).
- **Zod** for runtime validation, with TypeScript types inferred from the schemas.

## 2026-12-21 — Local-first, no telemetry

All data lives on the user's device. No accounts, no analytics, no network calls for core
features. Export and import use a versioned JSON envelope.

## 2026-12-21 — Internal units: km, litres, ISO dates

Data is stored in kilometres, litres and ISO `YYYY-MM-DD` dates. Miles and other display
units are converted in the UI. 1 mile = 1.609344 km exactly.

## 2026-12-21 — Due status: whichever limit comes first

A service is due when either its distance or its time interval is reached, whichever comes
first. "Due soon" starts at the smaller of 10% of the interval or 1,000 km / 30 days, but
never at zero.

## 2026-12-21 — CI actions pinned by full commit SHA

Third-party actions are pinned by full commit SHA, with the release tag in a comment, so a moved
tag cannot change what runs. SHAs were checked with `git ls-remote` against GitHub:

- `actions/checkout` v7.0.1 → `3d3c42e5aac5ba805825da76410c181273ba90b1`
- `actions/setup-node` v7.2.0 → `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`

Dependabot proposes updates weekly.

## 2026-12-21 — Tooling versions

ESLint 10 and TypeScript 6.0. TypeScript 7 is out but `typescript-eslint` 8 supports only
TypeScript below 6.1, so we stay on 6.0 until it catches up.

## 2026-12-21 — Code of conduct adopted by reference

`CODE_OF_CONDUCT.md` adopts the Contributor Covenant 2.1 by link with a short summary and our
reporting route, instead of copying the full text. The full text can be pasted in verbatim later
if preferred.

## 2026-12-22 — One register for fluids and parts; export schema version 2

Fluids and parts share one `RegisterEntry` shape with a `category`, because they record the same
things (product, spec, amount, cost, date, odometer, who did it, receipts, the manual's value).
Tyre details are an optional sub-object. Export files move to `schemaVersion: 2`; version 1 files
are still read and upgraded (their fluid entries become register entries). Tests cover a real
version 1 file.

## 2026-12-22 — Photos: re-encoded on the device, kept out of exports by default

Picked photos are drawn to a canvas at most 1600 px on the long edge and saved as JPEG. Encoding
from canvas pixels drops EXIF data, including location. Bytes are stored in IndexedDB as an
`ArrayBuffer`. Exports leave photos out unless the user ticks "Include photos".

## 2026-12-22 — Mix-up warnings, never product advice

`@tsugi/knowledge` warns about known dangerous mix-ups (silicone vs glycol vs mineral brake fluid,
refrigerant types, gearbox fluid kinds) and cautions when coolant or steering fluid type changes.
It never says a product is right for a vehicle; the form says so next to the warnings.

## 2026-12-22 — Tyre pressures stored in kPa

Pressures are stored in kPa and shown in the unit picked in Settings (psi by default, kPa or
bar). 1 psi = 6.894757 kPa.

## 2026-12-22 — Explainers and fault codes written from scratch

`@tsugi/knowledge` holds 47 explainers (8 fluids, 13 parts, 26 warning lights) written for Tsugi
and licensed CC BY 4.0. `@tsugi/dtc` describes about 200 common generic OBD-II codes in our own
words; no published list (such as dtcdb, OBDb or standard text) was copied or imported. Sensor
codes that follow the usual five-step pattern (circuit, range, low, high, intermittent) are
generated from one description per sensor. Manufacturer-specific codes are never described, and
codes whose meaning we were unsure of were left out.

## 2026-12-22 — Screens beyond the garage load on demand

All screens except the garage and vehicle page are loaded with `React.lazy`, so the first screen
does not wait for the explainers, fault codes or record forms.

## 2026-12-22: Triage is fixed rules, scenarios first

- **Decision**: `@tsugi/triage` uses fixed keyword rules (clause splitting, typo correction,
  negation) with no AI and no network. The 56 evaluation scenarios were committed before any
  rule (commit 29820fb) and are never weakened to make a rule pass.
- **Why**: safety advice must be predictable, testable and work offline. A dangerous case that is
  under-triaged fails `npm run eval:triage`, `npm test` and CI.
- **Uncertainty**: text that matches nothing is rated "get checked soon", never "monitor", and
  shows follow-up questions. A "yes" to a follow-up raises the level.
- **No DIY**: brakes, steering, airbags, fuel, high voltage, suspension and tyres are flagged for
  professional inspection only.
- **Brief privacy**: plate, VIN and the names of who did the work are hidden unless the owner
  ticks "Show plate, VIN and names" for that brief.
