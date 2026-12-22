# Launch checklist

The steps from "private and tested by Dan" to "public, released and ready to apply". **Every
step needs Dan's OK before it is done.** Most are one-way or visible to the world, so they are
listed here rather than done automatically.

Commands are for PowerShell or Git Bash on the machine where `gh` is logged in as the owner.

| #   | Step                                    | Who                           | Needs Dan's OK  |
| --- | --------------------------------------- | ----------------------------- | --------------- |
| 1   | Test the app and list what feels wrong  | Dan                           | n/a (Dan's own) |
| 2   | Fix what Dan finds                      | Claude                        | yes             |
| 3   | Mechanic review of the safety wording   | A mechanic, then Claude fixes | yes             |
| 4   | Decide about the old fixture in history | Dan                           | yes             |
| 5   | Make the repository public              | Dan (or Claude on Dan's word) | yes             |
| 6   | Private vulnerability reporting         | Claude on Dan's word          | yes             |
| 7   | Secret scanning and Dependabot alerts   | Claude on Dan's word          | yes             |
| 8   | Branch protection for `main`            | Claude on Dan's word          | yes             |
| 9   | GitHub Pages                            | Claude on Dan's word          | yes             |
| 10  | v0.1.0 release and tag                  | Claude on Dan's word          | yes             |
| 11  | npm scope check and first publish       | Dan (account), then Claude    | yes             |
| 12  | OpenSSF Scorecard                       | Claude on Dan's word          | yes             |
| 13  | Apply to Claude for Open Source         | Dan                           | n/a (Dan's own) |

**Status on 22 Dec 2026:** the old fixture (step 4) was left in history, as recorded in
`docs/decisions.md`. Steps 5 to 8 are done: after the release test pass (`docs/test-report.md`)
and Dan's request to make Tsugi public, the repository was made public, and private
vulnerability reporting, secret scanning with push protection, Dependabot alerts, branch
protection and topics were turned on. Steps 1–3 and 9–13 are not done.

## 1. Dan tests

Open <http://127.0.0.1:4173> (start it with `npm run build` then `npm run preview`). Follow the
tap-through in the latest report, and write down anything confusing, wrong or missing.

## 2. Fix Dan's findings

Each fix goes through `npm run check` and `npm run e2e`, then CI.

## 3. Mechanic review

Print [mechanic-review.md](mechanic-review.md) or send it by email. It covers the danger signs,
the three result levels with examples, the warning-light advice and the two "stop" fault codes.
Apply the changes, run `npm run eval:triage`, and record the review in `docs/decisions.md`
(with the reviewer's permission, credit them by name).

## 4. Old test fixture in history

Commit `444c69a` used a real car make and model as test values; `59f63d7` replaced them the same
day. No current file contains them. Options:

- **Leave it** (recommended): it is a fixture value, not copied material, and it is already
  recorded in `docs/decisions.md`.
- **Rewrite history** before going public: this changes every commit id and needs a force-push.
  Only do this with Dan's explicit OK.

## 5. Make the repository public

```sh
gh repo edit danialfitri/tsugi --visibility public --accept-visibility-change-consequences
```

Before this, re-run the history scan (`docs/decisions.md`, "History scan") and check that the
Actions logs contain nothing private.

## 6. Private vulnerability reporting

`SECURITY.md` already points to it.

```sh
gh api -X PUT repos/danialfitri/tsugi/private-vulnerability-reporting
```

## 7. Secret scanning, push protection and Dependabot alerts

```sh
gh api -X PATCH repos/danialfitri/tsugi -f "security_and_analysis[secret_scanning][status]=enabled" -f "security_and_analysis[secret_scanning_push_protection][status]=enabled"
gh api -X PUT repos/danialfitri/tsugi/vulnerability-alerts
```

## 8. Branch protection for `main`

Requires pull requests and passing CI. Save as `protection.json`:

```json
{
  "required_status_checks": {
    "strict": true,
    "contexts": [
      "Check (ubuntu-latest)",
      "Check (windows-latest)",
      "Check (macos-latest)",
      "End-to-end (production build, chromium)",
      "End-to-end (production build, firefox)",
      "End-to-end (production build, webkit)",
      "Secret scan (full history)"
    ]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": { "required_approving_review_count": 0 },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
```

```sh
gh api -X PUT repos/danialfitri/tsugi/branches/main/protection --input protection.json
```

## 9. GitHub Pages

`.github/workflows/pages.yml` is prepared and only runs when started by hand.

```sh
gh api -X POST repos/danialfitri/tsugi/pages -f build_type=workflow
gh workflow run pages.yml
```

The site will be at `https://danialfitri.github.io/tsugi/`. Then add that link to the README
and to `docs/application/evidence.md`, not before.

## 10. v0.1.0 release and tag

1. Set `"version": "0.1.0"` in the root and every workspace `package.json`, and move the
   `[Unreleased]` section of `CHANGELOG.md` to `[0.1.0] - <date>`. Commit and push; wait for CI.
2. Tag and release:

```sh
git tag -a v0.1.0 -m "Tsugi v0.1.0"
git push origin v0.1.0
gh release create v0.1.0 --title "Tsugi v0.1.0" --notes-file CHANGELOG.md --verify-tag
```

## 11. npm scope and first publish

The packages are named `@tsugi/schema`, `@tsugi/scheduler`, `@tsugi/knowledge`, `@tsugi/dtc` and
`@tsugi/triage`. On 22 Dec 2026, `npm view @tsugi/schema` returned "404 Not Found" (no such
package), but that does not prove the `tsugi` **scope** is free.

1. Dan signs in at npmjs.com and tries to create the organisation `tsugi` (free for public
   packages). If it is taken, pick another scope and rename the packages first.
2. On npm, add this repository's `release.yml` as a trusted publisher for each package.
3. Remove `"private": true` from each package, commit, push, wait for CI.
4. Dry run, then publish:

```sh
gh workflow run release.yml
gh workflow run release.yml -f publish=true
```

## 12. OpenSSF Scorecard

`.github/workflows/scorecard.yml` is prepared and only runs when started by hand.

```sh
gh workflow run scorecard.yml
```

## 13. Apply

Read `docs/application/evidence.md` and `docs/application/draft.md`. As of 22 Dec 2026, **no
threshold is met**, so applying now is not recommended (see evidence.md). Re-check the numbers
after the steps above and once real users or contributors arrive.

Also close Dependabot pull request 1 (TypeScript 7), which can never pass until
`typescript-eslint` supports TypeScript 7:

```sh
gh pr close 1 --comment "TypeScript majors are held back until typescript-eslint supports them."
```
