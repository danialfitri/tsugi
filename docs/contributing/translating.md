# Translating Tsugi

All text shown in the app goes through i18next, and English is the only language today.

## Adding a language

1. Copy `apps/web/src/locales/en.json` to a new file named after the language code, for example
   `ms.json` for Malay.
2. Translate the values, never the keys. Keep `{{placeholders}}` exactly as they are, and keep
   plural keys (`_one`, `_other`) that your language needs.
3. Register the file in `apps/web/src/i18n.ts` under `resources`.
4. Run `npm run format`, then `npm run check` and look through the app in a phone-sized window. Long words can wrap
   differently, so check that nothing scrolls sideways.

## Safety wording

The safety check, triage results and the mechanic brief must keep their meaning exactly: "stop
now" must stay just as urgent, and nothing may read as "safe to drive". If a phrase is hard to
translate, say so in the pull request rather than softening it.

Explainers and fault code descriptions are not translatable yet.
