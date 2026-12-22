# Evidence (as of 22 December 2026)

Facts about Tsugi that anyone with access to the repository can check. Zeros are stated as
zeros. This file does not claim that any programme criterion is met: it only lists what exists.

## Position against the programme (22 Dec 2026)

**No qualifying threshold is met today, so applying now is not recommended.** This summary is
taken from the programme's published criteria; re-read the current page before applying.

| Route or requirement                                                       | Tsugi / owner today                                                       |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 500+ dependent repositories, or 100+ dependent packages                    | **0** (nothing is published; the repository became public on 22 Dec 2026) |
| 200,000+ monthly downloads                                                 | **0** (nothing is published to npm)                                       |
| 20+ outside contributors                                                   | **0**                                                                     |
| 100+ merged pull requests to other people's repositories in 12 months      | Not counted here (not a Tsugi fact)                                       |
| Core role on a recognised project, or a high criticality score             | **No** for Tsugi                                                          |
| "If you maintain something the ecosystem quietly depends on, apply anyway" | **Not true yet**: nobody depends on Tsugi                                 |
| GitHub account at least 2 years old                                        | Yes: created 2 Aug 2020                                                   |
| Public open-source activity in the last 90 days                            | **Yes**: Tsugi has been public since 22 Dec 2026                          |

False information or inflated metrics can disqualify an application, so every number here
comes from a command listed in the table below. The programme sends its activation link to the
email address tied to the GitHub account: check it is the same one used for Claude.

## Project

| Fact                   | Value (22 Dec 2026)                                                                                                 | How to check                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Repository             | github.com/danialfitri/tsugi                                                                                        | —                                                         |
| Visibility             | **Public since 22 Dec 2026**                                                                                        | Repository settings                                       |
| Licence                | Apache-2.0 (code), CC BY 4.0 (maintenance data)                                                                     | `LICENSE`, `NOTICE`, `packages/knowledge/data/LICENSE.md` |
| First commit           | 21 Dec 2026                                                                                                         | `git log --reverse`                                       |
| Commits on `main`      | 71                                                                                                                  | `git rev-list --count HEAD`                               |
| Commit authors         | Commits are made under the owner's account; every one credits Claude, who wrote the code                            | `git log --format='%an %ae'`                              |
| Stars, forks, watchers | **0**, **0**, **0** (public since 22 Dec 2026)                                                                      | Repository page                                           |
| External contributors  | **0**                                                                                                               | Contributors page                                         |
| External issues or PRs | **0**. 12 issues were written in the project (11 good-first). Two automated Dependabot PRs (one merged, one closed) | Issues and pull requests tabs                             |
| Releases, tags         | **0**                                                                                                               | Releases page                                             |
| npm packages published | **0** (all packages are marked `"private": true`)                                                                   | `package.json` files                                      |
| Deployed site          | **None** (not hosted; Pages is not enabled)                                                                         | Repository settings                                       |
| Users                  | **0 known**. There is no telemetry, so usage cannot be measured                                                     | `docs/architecture.md`                                    |

## How it was built

Claude (Claude Code) wrote the code, tests and maintenance content, working to the owner's
brief. The owner set the goals, the safety requirements, the scope and the look, and decides
what ships. The owner does not write code and, as of 22 Dec 2026, has not yet tested the app.
Every commit credits Claude in a `Co-Authored-By` line. Design decisions and their
reasons are logged in `docs/decisions.md`.

## What exists

- A local-first web app (installable PWA): garage, "what's due next", service and odometer log,
  fluids & parts register, photos with metadata stripped, backfill, weekly check, issues,
  explainers, fault-code lookup, symptom triage with a red-flag safety check, and a mechanic
  brief.
- Five TypeScript packages: `schema`, `scheduler`, `knowledge`, `dtc`, `triage`.
- 47 explainers and generic schedules under CC BY 4.0; 218 generic fault code descriptions, all
  written by Claude for the project, and not yet reviewed by a mechanic.
- Documentation: README, CONTRIBUTING plus six guides, architecture, assets, decisions,
  security policy, code of conduct and changelog.

## Quality checks (22 Dec 2026)

| Check                           | Result                                                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit and component tests        | 561 passing (`npm run check`), also in 4 time zones                                                                                                          |
| Coverage thresholds             | Packages 95%; web 80% lines / 75% branches                                                                                                                   |
| End-to-end tests (Playwright)   | 29 tests in Chromium, Firefox and WebKit at 4 screen sizes in CI: all passing (Chromium 56/56, Firefox 55/55, WebKit 55/55; one Chromium-only check skipped) |
| Accessibility                   | axe (WCAG 2.2 AA tags) on 13 screens and 5 dialogs in both themes: 0 violations; reflow, target size, focus and reduced-motion checks pass                   |
| Security                        | 0 requests to other origins; strict CSP; stored-XSS attempts shown as text                                                                                   |
| CI                              | Linux, macOS and Windows checks + e2e in 3 browsers + secret scan: all passing                                                                               |
| `npm audit --omit=dev`          | 0 vulnerabilities                                                                                                                                            |
| `npm audit` (incl. build tools) | 4 moderate, build-time only (see `docs/decisions.md`)                                                                                                        |
| Licences of shipped packages    | 13 packages, all MIT or Apache-2.0 (`npm run licences`)                                                                                                      |
| Full test report                | `docs/test-report.md`: 16 defects found and fixed, each with a regression test                                                                               |

## Triage accuracy: first-run figures

Text matching is a **backup**. The red-flag safety check decides first, and any danger sign
means "stop now". These are the text rules' results on phrases they had **not** seen, recorded
before any tuning:

| Set                             | First run | Stop-level phrases caught |
| ------------------------------- | --------- | ------------------------- |
| Held-out set 1 (25 phrases)     | 18 / 25   | 8 of 14                   |
| Held-out set 2 (20 paraphrases) | 13 / 20   | 5 of 12                   |
| Held-out set 3 (18 phrases)     | 16 / 18   | 8 of 10                   |
| Held-out set 4 (14 phrases)     | 11 / 14   | 5 of 8                    |

On 22 Dec 2026, an independent code review added 6 phrases to the tuning set. Their first run was
1 of 6 correct, with 4 dangerous under-triages. The cause is in `docs/decisions.md`.

After the rules were tuned, all 139 evaluation cases pass (62 tuning scenarios plus the 77
held-out phrases). That figure only shows the rules fit phrases they have now seen. It is not
a measure of accuracy on new phrases. The first-run figures above are the honest estimate. A mutation check (23 deliberate faults)
caught 21 before and 23 after every stop rule got its own test.

## Repository settings (22 Dec 2026)

Turned on when the repository became public: private vulnerability reporting, secret scanning
with push protection, Dependabot alerts, and branch protection on `main` (all seven CI checks
required; no force-push or deletion). Topics: car-maintenance, pwa, local-first, typescript.
Checked as a signed-out visitor: the page, the detected licence (Apache-2.0), README images and
links, issues and the CI badge ("passing").

## Known gaps

- The repository has been public only since 22 Dec 2026; nobody outside the project has used
  or reviewed Tsugi yet.
- No mechanic has reviewed the safety wording yet (`docs/mechanic-review.md` is ready).
- One real car brand appears in the history of an early test file (replaced the same day).
- English only. Screen-reader use has been tested automatically (axe), not by a person.
- Not tested on real phones. Automated tests run in Chromium, Firefox and WebKit; WebKit on
  Linux is not Safari on an iPhone.
