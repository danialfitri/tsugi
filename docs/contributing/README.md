# Contributor guides

Step-by-step guides for the most common contributions. Each one says which file to change, what
the checks expect, and how to test it.

| Guide                                            | For                                                     |
| ------------------------------------------------ | ------------------------------------------------------- |
| [Fluid and part categories](fluids-and-parts.md) | A new category in the fluids & parts register           |
| [Explainers](explainers.md)                      | A warning light, fluid or part explained in plain words |
| [Triage rules and scenarios](triage.md)          | Teaching "Something wrong?" a symptom                   |
| [Fault codes (DTC)](dtc.md)                      | A generic fault code description                        |
| [Model packs (future)](model-packs.md)           | Maker- or model-specific schedules: not accepted yet    |
| [Translating](translating.md)                    | Tsugi in another language                               |

Rules for every contribution:

- **Write everything yourself.** Do not copy text from owner's manuals, workshop manuals,
  websites, books or published code lists, even with small changes. Paraphrasing a table
  line by line still counts as copying.
- **No real car brands** in data, tests or screenshots. Use invented names such as
  "Example Motors".
- **Safety first.** Explainers and triage never give do-it-yourself steps for brakes, steering,
  airbags, fuel, high voltage, suspension or tyres. They say to have a professional inspect it.
- **Always point to the owner's manual** for intervals, specs and capacities.
- Run `npm run format`, then `npm run check`, before you open a pull request, and fill in the asset table in the pull
  request template.
