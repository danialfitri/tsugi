# Adding a fluid or part category

The register ("Fluids & parts") records what went into a vehicle. Categories are defined in
code so that every entry can be validated.

## Steps

1. **Add the category** to `FLUID_CATEGORIES` or `PART_CATEGORIES` in
   `packages/schema/src/register.ts`. Use lower-case words joined by dashes, for example
   `clutch-fluid`.
2. **Set the default unit** in `defaultUnitFor()` in the same file, if it is not litres (fluids)
   or pieces (parts).
3. **Add the label** to `apps/web/src/locales/en.json` under `register.categories`.
4. **Mix-up warnings (optional).** If two products in the category must never be mixed, add a
   check in `packages/knowledge/src/mixups.ts` with a test in
   `packages/knowledge/test/mixups.test.ts`. Use `danger` only where mixing can damage the system
   or make it unsafe. Keep the message short and say what to do: "Check the owner's manual and
   ask a workshop before topping up".
5. **Explainer (recommended).** Add a matching explainer with `registerCategory` set to the new
   id. See [explainers.md](explainers.md).
6. **Test.** Add a case to `packages/schema/test/register.test.ts`, then run `npm run format`, then `npm run check`.

## Things to avoid

- Brand or product names as categories. A category describes what something is, not who made it.
- Recommending a product. Tsugi records what was used; it never says what to buy.
