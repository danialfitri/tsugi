# Application draft (for the owner to edit)

> Draft written on 22 December 2026 from `evidence.md`. Every number below is in that file with
> a way to check it. The owner should read the programme's criteria and rewrite this in their own
> voice. **No criterion is claimed as met here.**

## What is Tsugi?

Tsugi (次, "next") is a free, open-source maintenance app for cars and motorcycles. It runs
entirely on the owner's device, with no account and no network calls. It answers "what is due
next?", keeps a record of fluids and parts, and turns "something feels wrong" into a clear,
private brief for a mechanic.

## Why I built it

_[Owner: your own reason, in your words.]_

## What exists today (22 Dec 2026)

- A working installable web app and five reusable TypeScript packages, with 492 unit and
  component tests and 25 end-to-end tests passing on Linux, macOS and Windows in CI.
- 47 plain-language explainers, generic schedules and 218 fault code descriptions, all written
  for the project and openly licensed.
- A symptom checker designed around safety: a red-flag check comes first, and text matching
  can only raise the urgency. On unseen phrases, the text rules alone scored 18/25, 13/20 and
  16/18 on first run, which is why they are only a backup.

## Honest status

- The repository is still **private**: 0 stars, 0 forks, 0 external contributors, 0 releases,
  0 published packages, 0 known users.
- It was built in two days with Claude Code as pair programmer.
- Twelve issues (eleven marked "good first issue") are written and ready for contributors once
  it is public.

## What I would do with the programme

_[Owner: plans for the six months, in your words. Possible items from the roadmap: going public,
real-device testing on iOS and Android, a second language, model packs from freely licensed
sources, and community-written held-out triage sets.]_
