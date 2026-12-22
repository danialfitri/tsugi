import { z } from 'zod';
import { Id, IsoDate, Kilometres, LocalFileRef, Notes } from './common.ts';
import { CurrencyCode } from './records.ts';

/** Everything the fluids and parts register can hold. Fluids first, then parts. */
export const FLUID_CATEGORIES = [
  'engine-oil',
  'coolant',
  'brake-fluid',
  'transmission',
  'power-steering',
  'differential',
  'washer',
  'ac-refrigerant',
] as const;

export const PART_CATEGORIES = [
  'oil-filter',
  'air-filter',
  'cabin-filter',
  'fuel-filter',
  'spark-plugs',
  'belts',
  'tyres',
  'battery',
  'brake-pads',
  'brake-discs',
  'wipers',
  'bulbs',
] as const;

export const RegisterCategory = z.enum([...FLUID_CATEGORIES, ...PART_CATEGORIES]);

/** Litres for most fluids, grams for refrigerant, pieces for parts. */
export const QuantityUnit = z.enum(['litres', 'grams', 'pieces']);

export const TyrePosition = z.enum([
  'all',
  'front',
  'rear',
  'front-left',
  'front-right',
  'rear-left',
  'rear-right',
  'spare',
]);

/**
 * A tyre DOT date code: four digits, week then year, for example `2423` for week 24 of 2023.
 */
export const DotDateCode = z
  .string()
  .regex(/^(0[1-9]|[1-4]\d|5[0-3])\d{2}$/, 'Use the four-digit date code, for example 2423');

export const TyreDetails = z.object({
  size: z.string().trim().min(1).max(40).optional(),
  /** Pressures are stored in kPa. */
  pressureFrontKpa: z.number().finite().positive().max(1000).optional(),
  pressureRearKpa: z.number().finite().positive().max(1000).optional(),
  dotCode: DotDateCode.optional(),
  position: TyrePosition.optional(),
  rotated: z.boolean().default(false),
});

/** One fluid or part put into the vehicle: what, how much, when, and who did it. */
export const RegisterEntry = z.object({
  id: Id,
  vehicleId: Id,
  category: RegisterCategory,
  brand: z.string().trim().max(60).default(''),
  product: z.string().trim().max(100).default(''),
  /** Type or specification printed on the product, for example "DOT 4" or "5W-30". */
  spec: z.string().trim().max(100).default(''),
  quantity: z.number().finite().positive().optional(),
  unit: QuantityUnit.optional(),
  cost: z.number().finite().nonnegative().optional(),
  currency: CurrencyCode.optional(),
  date: IsoDate,
  odometerKm: Kilometres,
  performedBy: z.string().trim().min(1).max(100).optional(),
  /** What the owner's manual says, typed in by the user. Tsugi never fills this in. */
  manualValue: z.string().trim().min(1).max(200).optional(),
  notes: Notes,
  attachments: z.array(LocalFileRef).default([]),
  tyre: TyreDetails.optional(),
});

export type RegisterCategory = z.infer<typeof RegisterCategory>;
export type QuantityUnit = z.infer<typeof QuantityUnit>;
export type TyrePosition = z.infer<typeof TyrePosition>;
export type TyreDetails = z.infer<typeof TyreDetails>;
export type RegisterEntry = z.infer<typeof RegisterEntry>;

export function isFluidCategory(category: RegisterCategory): boolean {
  return (FLUID_CATEGORIES as readonly string[]).includes(category);
}

/** The usual unit for a category, used to pre-fill forms. */
export function defaultUnitFor(category: RegisterCategory): QuantityUnit {
  if (category === 'ac-refrigerant') return 'grams';
  return isFluidCategory(category) ? 'litres' : 'pieces';
}

/** Reads a DOT date code into week and four-digit year. Assumes the 2000s. */
export function parseDotDateCode(code: string): { week: number; year: number } | null {
  if (!DotDateCode.safeParse(code).success) return null;
  return { week: Number(code.slice(0, 2)), year: 2000 + Number(code.slice(2)) };
}

/** Whole years since the tyre was made, counted from the Monday of its week. */
export function tyreAgeYears(code: string, today: string): number | null {
  const parsed = parseDotDateCode(code);
  if (!parsed) return null;
  const made = Date.UTC(parsed.year, 0, 1 + (parsed.week - 1) * 7);
  const now = Date.parse(`${today}T00:00:00Z`);
  const years = (now - made) / (365.25 * 24 * 3600 * 1000);
  return Math.max(0, Math.floor(years));
}

const KPA_PER_PSI = 6.894757;

export function psiToKpa(psi: number): number {
  return psi * KPA_PER_PSI;
}

export function kpaToPsi(kpa: number): number {
  return kpa / KPA_PER_PSI;
}
