# Application draft (for Danial to review)

> Drafted on 22 December 2026 from `evidence.md`. Every number is in that file with a way to
> check it. **No criterion is claimed as met.** As of today, no threshold is met (see
> `evidence.md`), so this draft is for later, once Tsugi has users. Tsugi has been public since 22 December 2026. Before
> submitting, re-check every number, and check that the email on your GitHub account is the
> same one you use for Claude: the activation link goes there.
>
> Blanks marked **[Danial: …]** are for things only you can say.

## Project

Tsugi (github.com/danialfitri/tsugi): a free, open-source, local-first maintenance app for cars
and motorcycles. Apache-2.0 for code; CC BY 4.0 for its maintenance data.

## Why I started it

I want owners of older cars to get the best experience keeping them in good shape: to understand
and appreciate their cars, and to keep using them to get around without botching repairs.

## Reach and impact

Honestly, there is no reach yet. Tsugi has been public since 22 December 2026. On that day it
has 0 stars, 0 forks, 0 outside contributors, 0 releases, 0 published packages and 0 known users (the app has
no telemetry, so usage could not be counted even if there were users).

What exists is a working v0.1 that runs entirely on the owner's device:

- a "what's due next" list, a service and odometer log, and a register of fluids and parts with
  mix-up warnings and tyre age
- a weekly check, an issue log, 47 plain-language explainers and 218 generic fault code
  descriptions, all written by Claude for the project, and not yet reviewed by a mechanic
- a symptom checker built around safety: owners first answer eight danger signs, and any sign
  means "stop now". Typed descriptions can only raise the urgency. On phrases the rules had not
  seen, the text matching alone scored 18/25, 13/20, 16/18 and 11/14 on first run, which is why
  it is only a backup.
- a one-page mechanic brief, so a mechanic gets a rough idea of the problem from the owner's
  own records

Before going public it went through a release test pass (`docs/test-report.md`): 561 unit and
component tests, and 29 end-to-end tests run in Chromium, Firefox and WebKit at four screen
sizes, with checks against WCAG 2.2 AA, the OWASP ASVS level 1 items that apply, PWA install
and offline use, and data safety. The pass found 16 defects, including three safety-related
triage gaps; each was fixed and given a regression test. An independent review and
a mutation check of the safety rules were part of it.

**[Danial: if Tsugi has users, contributors or mentions by the time you apply, add the real
numbers here, with links.]**

## How I will use the subscription

I will use it to develop Tsugi so that everyone who uses it can manage their vehicles and their
maintenance, and so that mechanics get a rough idea of what the problem is from the owner's own
data.

Concrete next steps already in the repository (from `docs/launch-checklist.md` and the open
issues):

- a mechanic review of the safety wording (`docs/mechanic-review.md`)
- testing on real phones (iPhone Safari and Android)
- a second language and a language picker (issues 4 and 5)
- a fifth set of unseen triage phrases, written by contributors rather than by Claude (issue 6)
- a tyre-age reminder (issue 8)

**[Danial: anything else you plan, in your words.]**

## Other information

- Claude wrote the code, tests and maintenance content, working to my brief. I set the goals,
  the safety requirements, the scope and the look, and I decide what ships. I don't write code
  myself. Every commit credits Claude.
- It is early: not yet reviewed by a mechanic, and not yet tested on real phones or by any
  outside user. Automated tests run in Chromium, Firefox and WebKit.
- My GitHub account was created on 2 August 2020.

**[Danial: anything else you want the reviewers to know.]**
