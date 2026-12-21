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
