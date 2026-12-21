# @tsugi/knowledge

Generic starting maintenance schedules used when a vehicle is added to Tsugi.

> **Generic, check your owner's manual.** These intervals are broad, conservative starting
> points written for Tsugi. They are not taken from any manufacturer and are not advice for your
> vehicle. Your owner's manual, and how and where you drive, always come first. Every interval
> can be edited in the app.

## Files

- `data/generic-schedules.json`: the schedule data.
- `src/index.ts`: the schema for that file and helpers that turn it into service items.
- `scripts/validate-data.ts`: run with `npm run validate:data` (also part of `npm run check`).

## Licence

The **data** in `data/` is licensed under
[Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).
Credit: "Tsugi contributors". The **code** in `src/` and `scripts/` is Apache-2.0, like the rest
of the project.
