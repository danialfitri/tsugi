import { z } from 'zod';
import { CurrencyCode } from './records.ts';
import { DistanceUnit } from './vehicle.ts';

/** App-wide preferences. Each vehicle can still choose its own odometer unit. */
export const AppSettings = z.object({
  distanceUnit: DistanceUnit.default('km'),
  currency: CurrencyCode.default('USD'),
});

export type AppSettings = z.infer<typeof AppSettings>;

export const DEFAULT_SETTINGS: AppSettings = AppSettings.parse({});
