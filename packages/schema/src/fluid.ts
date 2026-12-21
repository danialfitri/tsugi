import { z } from 'zod';
import { Id, IsoDate, Kilometres, Notes } from './common.ts';

export const FluidType = z.enum([
  'engine-oil',
  'coolant',
  'brake-fluid',
  'transmission',
  'power-steering',
  'differential',
  'washer',
  'ac-refrigerant',
]);

/** Volumes are stored in litres; refrigerant is usually measured by weight, in grams. */
export const FluidUnit = z.enum(['litres', 'grams']);

export const FluidEntry = z.object({
  id: Id,
  vehicleId: Id,
  type: FluidType,
  brand: z.string().trim().max(60).default(''),
  product: z.string().trim().max(100).default(''),
  /** Specification printed on the product, for example "API SP" or "DOT 4". */
  spec: z.string().trim().max(100).default(''),
  viscosity: z.string().trim().min(1).max(20).optional(),
  quantity: z.number().finite().positive(),
  unit: FluidUnit,
  date: IsoDate,
  odometerKm: Kilometres,
  /** What the owner's manual says, typed in by the user (for example "4.2 L with filter"). */
  manualValue: z.string().trim().min(1).max(200).optional(),
  notes: Notes,
});

export type FluidType = z.infer<typeof FluidType>;
export type FluidUnit = z.infer<typeof FluidUnit>;
export type FluidEntry = z.infer<typeof FluidEntry>;
