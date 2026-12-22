# Triage rules and scenarios

"Something wrong?" is a safety tool, so changes follow strict rules. Read the triage section of
the main README first: the **red-flag check is the safety net, and text matching is a backup**.

## How it fits together

- `packages/schema/src/redflags.ts`: the eight danger signs. Any sign means "stop now".
- `packages/triage/src/rules.ts`: text rules. Each rule has a level, plain advice, patterns (all
  words in a pattern must appear in one clause), optional `unless` words, and honest
  possibilities marked `common` or `possible`.
- `packages/triage/src/text.ts`: spelling fixes and word forms (for example "breaks" to "brakes").
- `packages/triage/eval/`: evaluation files that run in CI.

## Adding or changing a rule

1. **Write the scenario first.** Add it to `eval/scenarios.json` with the level you expect,
   **before** touching any rule. Mark it `"dangerous": true` if under-rating it could hurt
   someone.
2. Run `npm run eval:triage` and note the result.
3. Change the rules in general terms: a word family or a pattern, never the exact sentence.
4. Run `npm run eval:triage` and `npm run check` again.

## Hard rules

- **Never lower an expected level to make a test pass.** If you think an expectation is wrong,
  say so in the pull request and explain why.
- A dangerous scenario rated below its expected level fails the build.
- Text rules may only raise the level. They can never override the red-flag check.
- No result may read as "safe to drive".
- No do-it-yourself steps for brakes, steering, airbags, fuel, high voltage, suspension or tyres.
- Held-out files (`heldout-*.json`) record a first-run result in `docs/decisions.md` before any
  rule is tuned against them. Keep that record honest when you add a new set.
