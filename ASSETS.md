# Assets

Every image, icon, font and data file in Tsugi, with its source and licence.

| Asset                                                  | Source                                                                 | Licence    |
| ------------------------------------------------------ | ---------------------------------------------------------------------- | ---------- |
| `apps/web/public/icon.svg`, `icon-maskable.svg`        | Drawn for Tsugi (simple gauge shape)                                   | Apache-2.0 |
| `apps/web/public/icons/*.png`                          | Rendered from the SVGs above by `npm run icons`                        | Apache-2.0 |
| UI icons in `apps/web/src/ui/Icon.tsx`                 | Drawn for Tsugi as inline SVG paths                                    | Apache-2.0 |
| Fonts                                                  | None bundled: the device's own system font is used                     | n/a        |
| `packages/knowledge/data/generic-schedules.json`       | Written for Tsugi, generic intervals only                              | CC BY 4.0  |
| `packages/knowledge/data/explainers.json`              | Written for Tsugi, not copied from any manual or website               | CC BY 4.0  |
| Fault code descriptions in `packages/dtc/src/codes.ts` | Written for Tsugi, not copied from any published list                  | Apache-2.0 |
| Triage rules and scenarios in `packages/triage`        | Written for Tsugi. Held-out sets 1 and 3 were supplied for the project | Apache-2.0 |
| Screenshots in `docs/screenshots/`                     | Taken from Tsugi with invented sample data                             | CC BY 4.0  |

There are no third-party images, logos, fonts, sounds or datasets. There are no real car
brands: sample data uses invented names such as "Example Motors".

When you add an asset, add a row here and fill in the asset table in the pull request template.
