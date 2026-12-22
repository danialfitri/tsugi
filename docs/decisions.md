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

## 2026-12-22: Held-out triage check, first run recorded before any change

The 56 tuning scenarios pass, but the rules were written against them. To see how they
generalise, 25 phrases supplied by the project coordinator were run **once, before any rule
change**. First-run result (rules at commit df1d075):

- **18 of 25 met their expected level.**
- **6 of 14 "stop now" phrases were under-triaged to "get checked soon"** (none fell to
  "monitor", because anything unrecognised defaults to "soon"):
  - "I press the brake and nothing happens"
  - "had to pump it three times before it slowed down"
  - "wheel feels like it's about to come off"
  - "car just died on the highway while I was overtaking"
  - "brake no feel already, car cannot stop"
  - "there is a puddle of fuel under the car"
- 1 over-triage: "smoked a cigarette in the car and now it smells" was rated "stop now".
- 7 of 7 "at least get checked soon" passed, but "sweet smell and coolant keeps dropping" passed
  only through the uncertain default, not through a rule.

Fixes were made as general rules (brake with "nothing", "no feel", pumping, "cannot stop";
wheels "coming off"; the engine dying or cutting out while driving; fuel puddles; tobacco smoke;
coolant dropping or a sweet smell). The phrases are now in `eval/heldout.json`, which runs in CI.
The second measurement is recorded below.

### Second held-out measurement (my own 20 paraphrases)

After the first fixes I wrote 20 new phrases of my own (`eval/heldout-2.json`: 12 stop, 5 soon,
3 must-not-be-stop) and ran them **once before changing anything**. Caveat: I wrote them knowing
how the rules work, so this measures generalisation less strictly than phrases from someone
else would.

- **13 of 20 met their expected level.**
- **7 of 12 "stop now" phrases were missed.** One was a serious miss: "brake pedal is mushy and
  goes down slowly at the lights" was rated **monitor**. Typo correction turned "mushy" into
  "musty", which then matched the A/C smell rule. The other six fell to "get checked soon":
  "I can hardly turn the wheel, power steering gone", "strong gas smell when I park in the
  garage", "engine temperature warning is flashing and the fan is roaring", "lost all
  acceleration on the expressway", "tread is peeling off the tyre" and "engine stalled in the
  fast lane and won't restart".
- 5 of 5 "soon" and 3 of 3 "must not be stop" passed.

General fixes:

- **Typo correction** now ignores words shorter than 6 letters, because short real words are too
  easily turned into other real words.
- **Safety floor**: if a safety word (brake, pedal, steering, tyre, smoke, burn, flame, fire,
  overheat, temperature, stall, airbag, ABS) appears, not negated and not described as normal,
  the result is never "monitor". It becomes "get checked soon" with the follow-up questions. A
  minor match can no longer hide a safety problem that no rule understood.
- More synonyms: gas means fuel; temp means temperature; acceleration means power; expressway
  and freeway mean highway; mushy and squishy mean soft. Also added: stalling or dying in any
  driving context, peeling tread, and temperature warnings.

After the fixes: 56 of 56 tuning cases, 25 of 25 first held-out cases and 20 of 20 second
held-out cases pass, with 0 dangerous cases under-triaged. These are tuned results now, not
held-out ones. The next honest measurement needs phrases nobody has tuned against, ideally
from real owners.

No expected level was changed. I agree with all the supplied levels. One remark: "how do I break
in a new engine" is a question, not a symptom. Tsugi rates it "get checked soon" (unknown text),
which stays within its allowed range but is not a meaningful answer.

### Third held-out measurement (coordinator's set, text rules only)

Run once with the rules at commit 2ab6db2, before any change (`eval/heldout-3.json`):

- **16 of 18 met their expected range.**
- **8 of 10 "stop now" phrases were caught. Two dangerous misses were rated "get checked soon"**:
  "turned the wheel and the car kept going straight" and "gauge hit H and it's boiling over".
- 5 of 18 passed only through the "unknown text means get checked soon" default, not through a
  rule.

Across the three first runs, free text caught 8/14, 5/12 and 8/10 of the "stop now" phrases.
That is why text matching is now a backup and not the main safety net: see the red-flag check
below.

## 2026-12-22: Dependency audit

- `npm audit --omit=dev`: **0 vulnerabilities** in what ships to users.
- `npm audit` (all): **4 moderate**, all in build tooling only: `glob` (GHSA-3g3m-2fjr-6pw4)
  and `minimatch` (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4), pulled in by `workbox-build`,
  which `vite-plugin-pwa` uses to generate the service worker. They run only while building,
  on our own files. They never run in the browser.
- npm's suggested fix downgrades `vite-plugin-pwa` by a major version, so I did not apply it. An
  override to glob 13 did not resolve cleanly. Decision: wait for an upstream `workbox-build`
  release, which Dependabot will offer. Revisit before any public release.
- Licences of installed packages: MIT, ISC, Apache-2.0, BSD-2/3, BlueOak-1.0.0, CC-BY-4.0 and
  MPL-2.0. The MPL-2.0 packages (`axe-core`, `@axe-core/playwright`, `lightningcss`) are
  development tools and are not shipped. Packages with no licence field are our own workspace
  packages.

## 2026-12-22: Accessibility checks found and fixed

- axe found white text on the selected segment button at 3.0:1 contrast. Primary buttons used
  the same colours on a gradient, which axe cannot measure. Both now use fills of at least
  4.5:1 against white (WCAG AA).
- While a screen loaded, a second `<main>` was rendered. The loading placeholder is now a status
  region.
- `e2e/a11y.spec.ts` checks 15 screen states in dark and light for WCAG 2.1 A and AA, plus
  keyboard-only use. It runs in CI.

## 2026-12-22: Photo privacy, proven in a real browser

`e2e/photos.spec.ts` uploads a JPEG we generate, with EXIF camera make and model, orientation,
GPS position and an XMP packet. It reads the stored bytes back from IndexedDB. The stored file
is downscaled (3000×2000 to 1600×1067) and has no EXIF/APP1 segment and no camera, GPS or XMP
text. The only header segments left are JFIF and the browser encoder's own standard sRGB
colour profile (ICC), which describes colours, not the photo or the person. A photo tagged
as rotated is stored upright with the rotation applied, and an unreadable file stores nothing
and shows an error.

## 2026-12-22: History scan before going public

I scanned every commit for secrets, email addresses, and car, oil, tyre and game brand names:

- Authors and committers: one identity, the GitHub noreply address. The other emails in the
  history are the `Co-Authored-By` trailer and an npm package author's address in
  `package-lock.json` (public registry metadata).
- Secrets: none found. Matches were package names (`js-tokens`) and workflow wording. gitleaks
  in CI also passes on the full history.
- Brands: one real car brand was used as a test fixture value in commit 444c69a and was replaced
  by "Example Motors" in 59f63d7 the same day. It is not in any current file. Removing it from
  history would mean rewriting history, which needs the owner's decision before the repository
  goes public.

## 2026-12-22: TypeScript 7 held back

Dependabot's grouped dev-tooling update (pull request 1) moves TypeScript from 6 to 7. That
fails to install, because `typescript-eslint` 8 accepts TypeScript up to 6. Dependabot now
skips TypeScript major versions. We will upgrade TypeScript together with a `typescript-eslint`
release that supports 7. The open pull request is left for the owner to close. Dependabot
should open a smaller group without TypeScript on its next run.

## 2026-12-22: Review found text rules dropping stop-level phrases

An independent code review found two text-matching shortcuts that hid danger words:

- A clause containing "fine", "ok", "normal" or "good" **anywhere** was ignored completely. As a
  result, "smoke from the bonnet and I am not ok" and "radio is fine and the brakes failed" were
  rated "soon".
- A negator **anywhere** before a term cancelled it. As a result, "there is no warning light and
  the brakes are spongy" was rated "soon".

Six scenarios went into `eval/scenarios.json` first. Their first run: **4 dangerous under-triaged
and 1 over-triaged out of 6.** The fix: a negator only applies within three words before a
term, and a "normal" word only cancels a match when it is near the matched words and not
itself negated ("the steering is not normal" still counts). After the fix, all four dangerous
cases are rated "stop".

One expectation was changed: I had expected "My brakes are good, no problems" to be rated
"monitor". It matches no rule, so the existing safe default ("unclear text is at least soon")
applies. I raised the expectation to "soon", the safer level, to match that design. Expectations are
never lowered. The red-flag check still decides first in the app, either way.

## 2026-12-22: Independent code review

A separate read-only review pass over the whole codebase reported 18 findings. Fixed:

- triage text gaps (see the entry above)
- fault codes not raising the level
- the brief showing a result before the safety check
- names in default exports
- imports that silently drop photos or plates, or fail without a message
- writes that skipped validation or were not atomic
- the backfill double save
- orphaned issue photos
- the blank page on a bad link or failed load
- the odometer rounding refusal
- the dialog focus trap, page titles and hint linking
- "All good" wording
- tyre rotation's safety level
- the missing root `preview` script and two wrong claims in `docs/architecture.md`

Left for later and filed as issues:

- a way to remove a photo from the picker before saving, and cleanup of photos picked into a
  form that is then cancelled
- error messages for the few remaining single-field writes (deleting a register entry, saving
  the safety answer), which fail only if the browser's storage itself fails

Process note: while counting fault codes, the reviewer ran `npx tsx` once. This put the
`tsx` package into npm's user-level download cache, outside the repository. Nothing in the
repository changed, and nothing was installed globally.

## 2026-12-22: Release test pass

Before going public, Tsugi was tested against common standards (WCAG 2.2 AA, OWASP ASVS level
1 for a client-only app, PWA install criteria) in three browser engines and four screen
sizes. The full method and results are in `docs/test-report.md`.

Decisions made along the way:

- **Run Firefox and WebKit in CI only.** Downloading those browsers to the owner's machine was
  not approved, so they run on GitHub's machines. The matrix found three real defects (a
  blocked `eval`, focus hidden behind the tab bar, and sideways scrolling with wider fonts).
- **The new app version takes over at once** (`skipWaiting`, `clientsClaim`). Before, a fix
  could wait for days until every tab was closed. The cost: a tab left open on the old version
  may fail to open a screen it had not loaded yet, and shows the error screen until reloaded.
  Stored data is not affected.
- **Zod's code compiling is switched off** (`z.config({ jitless: true })`). It is blocked by
  the CSP anyway, and validation speed does not matter at Tsugi's sizes.
- **Imports over 500 MB are refused before reading**, to protect memory on phones. A very
  large export with photos could pass that; this is listed as a known issue.
- **Set 4 was run once and recorded before any change** (11/14, 3 dangerous), as with sets
  1–3. The mutation check showed two stop rules no test would catch if lowered; every stop
  rule now has its own test.
- **"Not" followed by stop, keep or quit no longer counts as a negation**, so "would not stop
  smoking" keeps the danger. Found by the independent review.
