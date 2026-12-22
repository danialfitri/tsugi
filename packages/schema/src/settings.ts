import { z } from 'zod';
import { CurrencyCode } from './records.ts';
import { DistanceUnit } from './vehicle.ts';

export const PressureUnit = z.enum(['psi', 'kPa', 'bar']);
export type PressureUnit = z.infer<typeof PressureUnit>;

/** App-wide preferences. Each vehicle can still choose its own odometer unit. */
export const AppSettings = z.object({
  distanceUnit: DistanceUnit.default('km'),
  currency: CurrencyCode.default('USD'),
  pressureUnit: PressureUnit.default('psi'),
});

export type AppSettings = z.infer<typeof AppSettings>;

export const DEFAULT_SETTINGS: AppSettings = AppSettings.parse({});
