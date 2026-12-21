import { z } from 'zod';
import { Id, IsoDate, Kilometres } from './common.ts';

export const VehicleType = z.enum(['car', 'motorcycle']);
export const DistanceUnit = z.enum(['km', 'mi']);

/**
 * Identifying details that must never leave the device unless the user chooses to.
 * Kept in their own object so exports and screenshots can drop them in one step.
 */
export const VehiclePrivateDetails = z.object({
  plate: z.string().trim().min(1).max(20).optional(),
  vin: z.string().trim().min(1).max(17).optional(),
});

/** Where tracking started: used when a service item has never been recorded. */
export const VehicleBaseline = z.object({
  date: IsoDate,
  odometerKm: Kilometres,
});

export const Vehicle = z.object({
  id: Id,
  type: VehicleType,
  make: z.string().trim().min(1).max(60),
  model: z.string().trim().min(1).max(60),
  year: z.number().int().min(1886).max(2100),
  engine: z.string().trim().max(100).default(''),
  fuel: z.string().trim().max(60).default(''),
  odometerUnitPreference: DistanceUnit.default('km'),
  baseline: VehicleBaseline,
  private: VehiclePrivateDetails.default({}),
});

export type VehicleType = z.infer<typeof VehicleType>;
export type DistanceUnit = z.infer<typeof DistanceUnit>;
export type VehiclePrivateDetails = z.infer<typeof VehiclePrivateDetails>;
export type VehicleBaseline = z.infer<typeof VehicleBaseline>;
export type Vehicle = z.infer<typeof Vehicle>;

/** Returns a copy of the vehicle with plate, VIN and other private details removed. */
export function withoutPrivateDetails(vehicle: Vehicle): Vehicle {
  return { ...vehicle, private: {} };
}
