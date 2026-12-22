# Writing an explainer

Explainers live in `packages/knowledge/data/explainers.json` and are published under CC BY 4.0.
`npm run validate:data` checks every entry against the schema in
`packages/knowledge/src/explainers.ts`.

## Fields

| Field              | Required       | Notes                                                                                 |
| ------------------ | -------------- | ------------------------------------------------------------------------------------- |
| `id`               | yes            | Lower-case words joined by dashes. Unique.                                            |
| `kind`             | yes            | `fluid`, `part` or `warning-light`.                                                   |
| `title`            | yes            | What owners call it.                                                                  |
| `summary`          | yes            | What it does, in one or two plain sentences.                                          |
| `why`              | yes            | Why it matters.                                                                       |
| `howOften`         | yes            | General guidance only. Every explainer page already shows an owner's-manual reminder. |
| `signs`            | yes            | Signs of trouble an owner can notice.                                                 |
| `ifIgnored`        | yes            | What happens if nothing is done.                                                      |
| `safety`           | yes            | `urgent`, `caution` or `routine`. A red warning light is never routine.               |
| `professional`     | yes            | `true` if work on it belongs with a qualified professional.                           |
| `colour`, `action` | warning lights | The light's usual colour, and what to do when it comes on.                            |
| `registerCategory` | no             | Links a fluid or part to its register category.                                       |

## Style

- Short sentences, everyday words, no jargon without an explanation.
- Describe; do not instruct repairs. "Have the brakes inspected" rather than "replace the pads".
- Urgent advice comes first in `action` for warning lights: "Stop safely as soon as you can…".
- Your own words only. Do not copy or closely paraphrase any manual or website.

## Check it

```sh
npm run format          # formats the JSON the way the checks expect
npm run validate:data
npm run check
```

Then run `npm run dev`, open Learn, and read your entry on a phone-sized window.
