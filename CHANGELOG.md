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
- `@tsugi/triage` package with 62 tuning scenarios and four held-out sets (77 phrases), all
  run in CI. First-run results on unseen phrases were 18/25, 13/20, 16/18 and 11/14. These are recorded
  in docs/decisions.md and the README, because text matching is a backup only.
- Safety check before any triage result: eight danger signs. Any of them means "stop now", and
  "not sure" is never rated below "get checked soon". Text can only raise the level. Used by the
  symptom checker, every issue, the weekly check and the mechanic brief.
- End-to-end tests for every main flow at phone and desktop size, a real-browser photo privacy
  test, an offline test and axe accessibility checks (dark and light), all run in CI.
- Secret scanning of the full history in CI. GitHub Actions are pinned by commit.
- PNG and maskable app icons; screens and libraries load on demand (main chunk 556 kB to 63 kB).
- Contributor guides, architecture notes, ASSETS.md, issue and pull request templates.
- Workflows for Pages, npm release and OpenSSF Scorecard, prepared but manual-only and not run.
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

- Release test pass (docs/test-report.md): end-to-end tests in Chromium, Firefox and WebKit at
  four screen sizes in CI; checks for other-origin requests, the CSP, stored XSS, reflow, target
  size, focus, reduced motion, install criteria and app updates; data-safety tests; a fourth
  held-out triage set (first run 11/14), a triage mutation check, a licence check and a
  performance script.
- Photos can be removed from a form, and photos from a cancelled form are cleaned up.
- One alert for any change that could not be saved, for example when storage is full.

### Changed

- Export files are now schema version 2. Version 1 files are still imported.
- Selected and primary buttons use darker blue fills to meet WCAG AA contrast.
- A saved safety-check answer on an issue shows as one line with "Change answer".

### Fixed (release test pass)

- Text triage: three stop-level phrasings from held-out set 4 now give stop; "would not stop
  smoking" no longer cancels the danger; a battery that "cannot hold a charge" is no longer a
  steering stop.
- A new app version takes over at once instead of waiting until every tab is closed.
- No eval attempts under the Content Security Policy (Firefox reported one on every screen).
- Keyboard focus is never hidden behind the tab bar, and narrow screens with wide fonts no
  longer scroll sideways.
- Exports with a byte-order mark are accepted; files over 500 MB are refused before reading;
  error messages are in plain English; long text fields have limits.
- The garage no longer jumps while each vehicle's status loads.

### Fixed (from an independent code review)

- Text triage no longer drops danger words when a clause also says something is "fine" or has
  a "no" earlier on. Fault codes rated "stop" now raise the result.
- The mechanic brief stays hidden until the safety check is answered.
- Exports leave out the names of who did the work by default, and photos no longer keep their
  original file names.
- Imports check that ids are unique and records belong to a vehicle in the file. They warn
  before removing photos, plates or VINs the file lacks, and always report a failure.
- Linked writes are atomic, every write is validated, a double click cannot save past services
  twice, and deleting an issue deletes its photos.
- A malformed link or a screen that fails to load no longer leaves a blank page.
- An unchanged odometer reading shown in miles is no longer refused.
- Focus stays inside open sheets and returns sensibly after a save. Each screen sets the tab
  title and moves focus to its heading. Field hints are linked to their inputs.
- Tyre rotation is marked "professional recommended". The garage says "Nothing due" instead
  of "All good".
