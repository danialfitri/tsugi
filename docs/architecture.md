# Architecture

Tsugi is a static, installable web app. Everything runs on the owner's device: there is no
server, no account and no network call after the app has loaded.

```
apps/web  (React UI, storage, screens)
   │
   ├── @tsugi/schema     data shapes and validation (Zod); export format and migrations
   ├── @tsugi/scheduler  works out when each service item is due
   ├── @tsugi/knowledge  generic schedules, explainers, mix-up checks (data under CC BY 4.0)
   ├── @tsugi/dtc        fault-code anatomy and generic code descriptions
   └── @tsugi/triage     red-flag check, text rules, mechanic brief
```

## Principles

- **Thin UI, logic in packages.** Packages are pure TypeScript with no I/O, so they are easy to
  test (95% coverage threshold) and could be reused by another app.
- **Validate at every boundary.** Every write to storage and every import goes through the Zod
  schemas in `@tsugi/schema`.
- **Local-first and private.** Data lives in IndexedDB (through Dexie). Exports are plain,
  versioned JSON. Plate, VIN and photos are left out of exports unless the owner chooses.
- **Offline by default.** A service worker precaches the whole app, including every lazily
  loaded screen. A Content Security Policy only allows the app's own files.

## The web app (`apps/web/src`)

| Folder      | What it holds                                                                  |
| ----------- | ------------------------------------------------------------------------------ |
| `db/`       | Dexie database (schema version 2), repositories, backup export and import      |
| `features/` | One folder per screen: garage, vehicle, register, backfill, check, issues, ... |
| `lib/`      | Routing (hash based), formatting, photo processing, base64                     |
| `ui/`       | Shared pieces: fields, sheets, notices, icons, photo picker                    |
| `locales/`  | All UI text (English), through i18next                                         |

Screens other than the garage and the vehicle page are loaded on demand (`React.lazy`), and
libraries are split into cached vendor chunks.

## Data flow

1. A screen reads with `useLiveQuery` (Dexie) and re-renders when data changes.
2. A form turns its values into plain input and calls a repository function in `db/`.
3. The repository validates the input with the schema and writes to IndexedDB.
4. Derived views, such as what is due next, triage results or the mechanic brief, are computed
   by the packages from the stored data. They are never stored.

## Photos

`lib/photos.ts` decodes the picture with `createImageBitmap` (applying any EXIF rotation),
draws it on a canvas no larger than 1600 px and encodes a new JPEG. Only those new pixels are
stored, so EXIF, GPS and XMP data never reach storage. `e2e/photos.spec.ts` proves this in a
real browser.

## Triage

1. **Red-flag check** (`@tsugi/schema` `RED_FLAG_IDS`): any danger sign means "stop now". "Not
   sure", or no answer, is at least "get checked soon".
2. **Text rules** (`@tsugi/triage` `rules.ts`): keyword patterns per clause, with typo fixes and
   negation. They can only raise the level.
3. **Fault codes:** a code with "stop" seriousness raises the level too, never lowers it.
4. **Evaluation:** `eval/` holds tuning scenarios and held-out sets. CI fails if any dangerous
   case is under-triaged.

The symptom checker, the issue page and the weekly check all use the same `useTriageView` hook,
which shows no result until the safety check is answered. The mechanic brief stays hidden until
the issue has an answer, and the issue form will not save without one. Tests check each route.

## Reliability

- Writes that belong together run in one IndexedDB transaction (for example, an issue opened
  from a weekly check and the link between them).
- A screen that fails to render or load shows a "Something went wrong" page with a reload
  button, and a malformed link falls back to the garage.
- After a screen change, the tab title names the screen and focus moves to its heading.

## Export format

`ExportEnvelope` has a `schemaVersion` (currently 2). Older files are migrated on import
(`migrateV1`), and files from a newer version are refused with a clear message. Imports also
check that ids are unique and every record belongs to a vehicle in the same file
(`checkIntegrity`). Before replacing data, the app warns if the file lacks photos, plates or VINs
that the device has. Exports leave out plate, VIN and names of who did the work unless the owner
ticks the option.

## Checks

- `npm run check`: lint, types, formatting, data validation, triage evaluation, unit and
  component tests with coverage.
- `npm run e2e`: Playwright against the production build, covering every main flow at phone
  and desktop size, photo privacy, offline use and axe accessibility checks.
- CI runs both on every push, on Linux, macOS and Windows (e2e on Linux), plus a gitleaks
  secret scan of the full history.
