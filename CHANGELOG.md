# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Symptom checker (Learn → Something wrong?) and triage on every issue: stop now, get checked
  soon or monitor, using fixed rules. The urgent message always comes first. Vague text gets
  follow-up questions and is never rated as minor.
- Mechanic brief: one page to print, save as PDF or copy as text. Plate, VIN and names are
  hidden by default.
- `@tsugi/triage` package with 56 evaluation scenarios run in CI.

- Monorepo scaffold with npm workspaces, TypeScript, ESLint, Prettier and Vitest.
- `@tsugi/schema`: validated data shapes for vehicles, service items, service records,
  fluids, odometer readings and issues, plus a versioned export envelope.
- `@tsugi/scheduler`: pure functions that work out when each service is due and explain it
  in plain language.
- CI on Linux, macOS and Windows; Dependabot for npm and GitHub Actions.
- `@tsugi/knowledge`: generic starting schedules for cars and motorcycles (CC BY 4.0), checked
  by `npm run validate:data`.
- Web app (PWA): garage, "what's due next" list with progress rings, service and odometer
  logging, editable intervals, settings with export and import, light and dark themes.
- Component tests and three Playwright end-to-end tests.
- Fluids and parts register for 20 categories, with tyre details (size, DOT date code and age,
  pressures, position, rotation), the owner's-manual value typed by the user, and warnings about
  dangerous mix-ups such as DOT 5 with DOT 3/4/5.1.
- Photos and receipts stored on the device, downscaled and stripped of metadata; optional in
  exports.
- Quick backfill of past services from a paper service book.
- Weekly check (oil, coolant, tyres, lights, wipers, warning lights) that can open an issue.
- Issue log with symptoms, conditions, fault codes, photos, status and a dated timeline.
- Learn tab: 47 plain-language explainers for fluids, parts and warning lights (CC BY 4.0), with
  search, and a fault code lookup that explains any code's structure and describes about 200
  common generic codes (`@tsugi/dtc`).

### Changed

- Export files are now schema version 2. Version 1 files are still imported.
