# Adding a fault code (DTC)

Generic fault code descriptions live in `packages/dtc/src/codes.ts`.

## Rules

- **Generic codes only** (P0xxx, P2xxx, P3400 and up, and B0, C0, U0). Manufacturer-specific codes
  (P1xxx, P30xx to P33xx, B1/B2, C1/C2, U1/U2) depend on the maker, so Tsugi does not describe
  them. The app already tells owners to ask a workshop for those.
- **Your own words.** Do not copy any published code list, even partly.
- **Leave it out if unsure.** A missing code is better than a wrong one.
- **Seriousness:** `stop` only where driving on is likely to cause damage or danger (for example
  overheating), `monitor` for minor emissions faults, `soon` for everything else.

## Steps

1. Add an `entry('P0xxx', 'Plain description')` line in the right place, or extend a family
   helper if the code is part of a regular sensor series.
2. Add a case to `packages/dtc/test/dtc.test.ts` if the code needs special handling.
3. Run `npm run format`, then `npm run check`, then look it up in the app under Learn → Fault code lookup.
