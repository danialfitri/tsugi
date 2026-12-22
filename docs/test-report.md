# Tsugi v0.1 release test report

|               |                                                                                                                                                                               |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Date          | 22 December 2026                                                                                                                                                              |
| Commit tested | `266bdb1` on `main` (CI run 51061688189, all 7 jobs green). Later commits change only documentation.                                                                          |
| Tested by     | Claude (Claude Code), who also wrote the code. One independent review was done by a separate Claude reviewer that had not written the code. No person has tested the app yet. |
| Local machine | Windows 11, Node 26.14.0, npm 11.21.3, Microsoft Edge 159 (Chromium) through Playwright 1.66.1, Vitest 5.1.2, axe-core 4.14.1                                                 |
| CI            | GitHub Actions: checks on Ubuntu, macOS and Windows; end-to-end on Ubuntu with Playwright's Chromium, Firefox and WebKit                                                      |

**Verdict: nothing found blocks making the repository public.** Every blocker and serious
defect found in this pass was fixed, and each fix has a regression test. What
remains is listed under "Known remaining issues" and "Not tested". The biggest of those: no
real phone, no screen-reader user, no mechanic and no outside person has used Tsugi yet.

## Summary

| Area                                           | Result                         | Notes                                                                        |
| ---------------------------------------------- | ------------------------------ | ---------------------------------------------------------------------------- |
| 1. Functional and regression                   | **Pass**                       | 561 unit and component tests; every v0.1 feature traced to at least one test |
| 2. Browsers and sizes                          | **Pass**                       | Chromium, Firefox and WebKit at 4 sizes in CI                                |
| 3. Accessibility (WCAG 2.2 AA, automated part) | **Pass**                       | axe on 13 screens and 5 dialogs in both themes, plus 7 targeted checks       |
| 4. PWA and offline                             | **Pass**                       | Install criteria, offline reload, update from an older cached version        |
| 5. Data safety                                 | **Pass**                       | Upgrades, broken and hostile files, storage failures, time zones, rounding   |
| 6. Security                                    | **Pass**                       | No other-origin requests, strict CSP, stored-XSS attempts, audits, licences  |
| 7. Performance                                 | **Pass, with two near-misses** | First paint 1.9 s and blocking time ~250 ms on a throttled phone profile     |
| 8. Triage                                      | **Pass after fixes**           | Set 4 first run **11/14** (3 dangerous); mutation check 21/23 then 23/23     |
| 9. Independent code review                     | **Done; all findings fixed**   | 3 serious, 8 minor                                                           |

## Defects found and fixed in this pass

Each defect has a regression test (16 is itself a test fix). For 1, 2, 7, 8, 9, 10, 11 and 14,
I ran the test without the fix and saw it fail. For the rest, the test was written against the
failure described.

| #   | Severity           | Defect                                                                                                                                                              | Fix and test                                                                                        |
| --- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 1   | Serious (safety)   | Triage set 4: three stop-level phrases rated "soon" ("couldn't hold it", "engine cut off while… round a bend", "steering locked up")                                | Rules and word forms added; set 4 now in CI                                                         |
| 2   | Serious (safety)   | Mutation check: lowering the `brake-warning` or `oil-pressure` rule to "soon" was not caught by any test                                                            | Every stop rule pinned by its own test; `npm run mutate:triage`                                     |
| 3   | Serious (safety)   | Review: "the engine wouldn't stop smoking" was read as "not smoking" and dropped from stop to soon                                                                  | "not stop/keep/quit" no longer cancels the danger; tests                                            |
| 4   | Serious            | Review: "battery couldn't hold a charge" and "can't control the heater fan" gave a false steering stop                                                              | Those patterns now need a direction word; tests                                                     |
| 5   | Serious (data)     | Photos could not be removed from a form, and photos from cancelled forms stayed in storage (issues #13, #14)                                                        | Remove button; unsaved photos cleaned up on close; a saved photo is never deleted (test)            |
| 6   | Serious (data)     | Deletes, status changes, settings and safety answers outside forms failed silently if storage was full or blocked                                                   | One alert for every failed write; tests for each kind                                               |
| 7   | Serious (data)     | An export file with a byte-order mark (some editors add one) was refused                                                                                            | Stripped before reading; test                                                                       |
| 8   | Serious            | A new app version stayed "waiting" until every tab was closed, so fixes did not reach users                                                                         | The new version takes over at once; e2e test proves a new worker took control and records were kept |
| 9   | Serious (security) | Firefox reported a blocked `eval` on every screen (a library tried to compile code; the CSP blocked it)                                                             | Switched off in the library; e2e test that no screen triggers any CSP violation                     |
| 10  | Serious (a11y)     | Keyboard focus could land under the fixed tab bar on small phones (WCAG 2.4.11)                                                                                     | Scroll padding; e2e test over 40 tab presses at 320×568                                             |
| 11  | Serious (a11y)     | At 320 px with wider fonts (as on Linux and some phones), the symptom checker and mechanic brief scrolled sideways (WCAG 1.4.10)                                    | Heading space fixed; e2e test of every screen in two wide fonts at 18 px                            |
| 12  | Minor              | A file over 500 MB would be read into memory before being refused                                                                                                   | Refused before reading; test                                                                        |
| 13  | Minor              | Over-long text showed a raw validator message; some fields had no length limit                                                                                      | Plain messages and `maxLength`; tests                                                               |
| 14  | Minor              | The garage jumped as each car's status loaded (layout shift 0.115)                                                                                                  | Space reserved; component test (0.000 after)                                                        |
| 15  | Minor              | Review: timeline notes and reading an import file could fail silently; export failures said "change could not be saved"; "Must be 0 or more" when 0 was the problem | All fixed; tests                                                                                    |
| 16  | Minor              | Review: the app-update, two-tab and reduced-motion tests could pass without checking their claim                                                                    | Tests tightened                                                                                     |

## 1. Functional and regression

**Method.** Every v0.1 feature in `CHANGELOG.md` was traced to the tests that exercise it;
then all unit, component and end-to-end tests were run.

| Feature                                                         | Unit / component tests             | End-to-end test                           |
| --------------------------------------------------------------- | ---------------------------------- | ----------------------------------------- |
| Garage, add vehicle, what's due next, progress rings            | scheduler, `App.test.tsx`          | add a vehicle and see what is due next    |
| Log a service, update odometer, editable intervals              | scheduler, records                 | log a service and watch the status change |
| Export and import (with and without private details and photos) | schema, `datasafety.test.ts`       | export and import round trip              |
| Settings: units, currency, theme                                | `App.test.tsx`, lib                | axe in both themes                        |
| Fluids and parts register, tyre age, mix-up warnings            | knowledge, records                 | record fluids and parts…                  |
| Photos: downscale, strip metadata, remove, cleanup              | photos, `Photos.test.tsx`          | photo privacy, rotation, unreadable file  |
| Backfill from a paper service book                              | records                            | add past services…                        |
| Weekly check into an issue and a brief                          | records, triage                    | weekly check with a problem…              |
| Issues: symptoms, codes, photos, status, timeline               | records                            | a new issue needs the safety check…       |
| Learn: explainers, search, fault codes                          | knowledge, dtc                     | learn: search explainers…                 |
| Symptom checker, safety check, triage                           | triage (251 tests, 139 eval cases) | symptom checker…; keyboard only…          |
| Mechanic brief: print, PDF, copy, privacy                       | triage brief, records              | weekly check…; stored XSS in the brief    |
| Offline and install                                             | —                                  | offline; install criteria; app update     |

**Result.** 561 unit and component tests pass (426 in the packages, 135 in the web app);
`npm run check` (lint, types, format, data validation, triage eval, tests with coverage
thresholds) passes. Dependabot PR #12 (Vitest 5, jest-dom 8) was merged once it passed CI;
the tested commit includes it. Gaps found while tracing were filled in this pass: removing photos,
failed writes outside forms, BOM files, huge files, app update, two tabs.

**Does not prove:** that the features are what an owner needs, or easy to use. Tests check
the behaviour Claude designed; only real use can show whether that design is right.

## 2. Browsers and screen sizes

**Method.** All end-to-end specs run on Playwright's Chromium, Firefox and WebKit, each at
small phone (320×640), large phone (430×932), tablet (820×1180) and desktop (1280×800). The
heavy specs (photos, offline, accessibility, standards, data) run at large-phone size in each
browser. Firefox and WebKit run in CI only: downloading those browsers locally was not
approved.

**Result.** CI run 51061688189: **Chromium 56/56; Firefox 55/55; WebKit 55/55**, with no failures and no retries. In Firefox and WebKit, the one layout-shift check is skipped by design, because only Chromium reports layout shifts. Two tests were flaky in Firefox on earlier runs: the CSP test waited on a console message instead of the browser's violation event, and the axe test sometimes stalled in an extra blank page that axe opens. Both were fixed without weakening them. A deliberate contrast failure is still reported. Locally, all specs pass in Edge (Chromium) at the four sizes.

The matrix found real defects 9, 10 and 11 above, which the single-browser run had missed.

**Does not prove:** behaviour on a real iPhone or Android phone. WebKit on Linux is not
Safari on iOS (different fonts, touch, storage limits and install flow), Playwright's phone
sizes are emulated, and no test used a real touch screen, on-screen keyboard or a slow device.

## 3. Accessibility (WCAG 2.2 AA)

**Automated.**

- axe (tags wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa) on all 13 screens and 5 dialogs
  (log service, update odometer, edit vehicle, add fluid or part, new issue), in dark and
  light themes: **0 violations**. This includes colour contrast.
- Keyboard only: add a vehicle and answer the safety check without a mouse.
- Focus visible and not hidden behind the tab bar (2.4.7, 2.4.11), 40 tab presses at 320×568.
- Reflow at 320 px and at 200% zoom on every screen, also with wide fonts at 18 px (1.4.10,
  1.4.4, 1.4.12).
- Target size: every control at least 24×24 px (2.5.8); main buttons are 44 px.
- Reduced motion: no animation longer than a blink when reduced motion is asked for (2.3.3).

**Needs a person** (not covered by any test here):

- 1.1.1 whether the text alternatives are meaningful; 1.3.1 and 1.3.2 whether the reading
  order makes sense with a screen reader.
- 2.4.3 whether the focus order is logical (only checked for one flow), 2.4.6 whether
  headings and labels are clear.
- 3.3.1–3.3.4 whether error messages and suggestions are understandable.
- 1.4.13 content on hover or focus; 2.5.1–2.5.4 pointer gestures and motion on a real touch
  device; 1.4.10 on a real phone at 400% zoom.
- 3.1.2, 3.2.x consistency and predictability as experienced by a user.
- Real use with VoiceOver, TalkBack and NVDA.

**Does not prove:** that the app is accessible to disabled people. axe finds roughly a third
of WCAG issues; the rest need people.

## 4. PWA and offline

- Install criteria: manifest with name, icons (incl. maskable), start URL, display mode and a
  registered service worker: **pass**.
- Offline: after one visit, the app reloads and works with the network cut: **pass**.
- Update: a new build replaces the cached one; the test proves a new service worker was found
  and took control, and every record survived: **pass** (after defect 8).
- Two tabs see each other's changes and neither loses a record: **pass**.

**Does not prove:** install on a real phone's home screen, behaviour after iOS clears storage
for an unused site, or a long offline period.

## 5. Data safety

`apps/web/src/db/datasafety.test.ts` and the schema tests cover:

- Upgrade from database version 1 to 2 keeps every row; export format 1 is migrated to 2.
- 8 broken files (not JSON, wrong shape, wrong version, bad dates, duplicate ids, broken
  links…) are refused and stored data is untouched.
- Hostile files: prototype pollution keys are ignored; over-long text is refused; files over
  500 MB are refused before reading; a failure midway through an import keeps the old data.
- Storage full or blocked: every write outside a form now shows an alert (defect 6).
- Two tabs open; an interrupted save leaves the old record (transactions).
- Dates: local "today" in UTC+13 and UTC−3:30 (Auckland, St John's), São Paulo, UTC; leap day;
  DST change days. The whole suite was run in 4 time zones: 561/561 in each of Pacific/Auckland, America/Sao_Paulo, America/St_Johns and UTC.
- km/mi rounding is stable after repeated conversion.

**Does not prove:** behaviour with a real full disk on a phone, with years of real data, or
when the browser evicts storage. Owners should export regularly; the app says so.

## 6. Security (OWASP ASVS 4.0 level 1, client-only items)

Tsugi has no server, accounts or network calls, so most of ASVS (authentication, sessions,
access control, server configuration) does not apply. The items that do:

| ASVS area                | Check                                                                                                              | Result           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------ | ---------------- |
| V5 input validation      | Every record and import is checked against a schema before it is stored                                            | Pass (tests)     |
| V5 output encoding / XSS | Script-like text in vehicle, issue, note, brief, print, copy and import is shown as text                           | Pass (e2e)       |
| V5 no `eval`             | No `eval`, `new Function` or `innerHTML` in app code; no CSP violations on any screen                              | Pass (grep, e2e) |
| V8 data protection       | Data stays in the browser; plate, VIN and names hidden in the brief and export by default; photo metadata stripped | Pass (tests)     |
| V9 communications        | Zero requests to other origins during a full session                                                               | Pass (e2e)       |
| V10 malicious code       | No telemetry, no third-party scripts; dependencies audited                                                         | Pass             |
| V12 files                | Imports size-limited and validated; photos re-encoded                                                              | Pass             |
| V14 configuration        | Strict CSP in the production build: `default-src 'self'`, no inline script, `object-src 'none'`, `base-uri 'self'` | Pass (e2e)       |

- `npm audit --omit=dev` (what ships): **0** vulnerabilities. Full `npm audit`: 4 moderate in
  build-time tools only, not shipped (`docs/decisions.md`).
- Secret scan of the full history: **clean** (CI job "Secret scan (full history)").
- Licences of the 13 shipped packages: all MIT or Apache-2.0, **0** not allowed
  (`npm run licences`).

**Does not prove:** security once hosted. `frame-ancestors` (clickjacking) and other headers
can only be set by a web host, and Tsugi is not hosted yet. Nobody has done a manual
penetration test.

## 7. Performance

`npm run perf`: production build, Edge with mobile emulation and 4× CPU slowdown.

| Measure                      | Empty app                    | With 10 vehicles and 2,000 records |
| ---------------------------- | ---------------------------- | ---------------------------------- |
| First contentful paint       | ~1.94 s                      | 336 ms (reload)                    |
| Largest contentful paint     | ~2.04 s                      | 516 ms (reload)                    |
| Layout shift                 | 0                            | 0.000 (was 0.115, defect 14)       |
| Total blocking time          | 227–266 ms                   | 41 ms                              |
| Transferred                  | 545 KB (incl. offline cache) | —                                  |
| Import of 262 KB file        | —                            | 1.6–1.8 s                          |
| Open a screen / open a sheet | —                            | 550–780 ms / 289–348 ms            |

Lighthouse itself was not run (downloading it was not approved); these figures come from the
browser's own performance APIs. First paint and blocking time on a cold load are slightly over
Lighthouse's "good" limits (1.8 s and 200 ms): a known issue, not a blocker.

**Does not prove:** speed on a real low-end phone.

## 8. Triage

- **Set 4 (14 new phrases), run once before any change, text only: 11/14, with 3 dangerous
  under-triages** (all rated "soon" instead of "stop"; output in
  `docs/test-evidence/triage-set4-first-run.txt`). After fixes: 14/14; set 4 is in CI.
- I agree with every expected level in set 4. One note: "check engine light flashing" is set
  as "at least soon"; the rules say "stop", which is stricter, and I think that is right.
- All 139 evaluation cases pass, with 0 dangerous under-triages. As before, this only shows
  the rules fit phrases they have now seen. **First-run figures across the four held-out sets:
  18/25, 13/20, 16/18, 11/14.**
- Mutation check (`npm run mutate:triage`): 23 deliberate faults (14 stop rules lowered, 9
  logic changes). **Before: 21/23 caught** (`brake-warning`, `oil-pressure` missed). After
  pinning every stop rule: **23/23**.

**Does not prove:** that triage is right for real descriptions by real owners, or that the
safety wording is correct. A mechanic review is still needed (`docs/mechanic-review.md`).

## 9. Independent code review

A separate Claude reviewer, which had not written the code, read every change since the last
review (read-only). It reported 3 serious and 8 minor findings plus nits: defects 3, 4, 15 and
16 above, and three accepted items listed below. All serious and minor findings were fixed or
are listed below with a reason.

## Known remaining issues

- Cold-load first paint (~1.9 s) and blocking time (~250 ms) on a throttled phone profile are
  a little over Lighthouse's "good" limits.
- A very large "include photos" export (over ~1,200 photos) would exceed the 500 MB import
  limit. Documented; the limit protects memory on phones.
- Two tabs editing the same record's photos at once could leave one photo missing (rare;
  found in review).
- A tab left open on an old version may fail to open a screen after an update, and shows the
  error screen; reloading fixes it.
- The layout-shift e2e check only runs in Chromium (other browsers do not report it); a
  component test covers the fix everywhere.
- 4 moderate `npm audit` findings in build tools (not shipped).

## Not tested: needs real devices or people

- Real iPhones (Safari) and Android phones; touch, on-screen keyboards, home-screen install.
- Screen readers used by a person; the manual WCAG criteria listed in section 3.
- A mechanic's review of the safety wording and the 218 fault-code descriptions.
- Real owners describing real problems (triage accuracy).
- Hosting headers, because Tsugi is not hosted.
