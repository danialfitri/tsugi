import { SafetyLevel, type ServiceItem, VehicleType } from '@tsugi/schema';
import { z } from 'zod';
import data from '../data/generic-schedules.json' with { type: 'json' };

export const KnowledgeItem = z
  .object({
    key: z.string().regex(/^[a-z0-9-]+$/, 'Use lower-case letters, digits and dashes'),
    name: z.string().trim().min(1).max(100),
    category: z.string().trim().min(1).max(60),
    intervalKm: z.number().int().positive().optional(),
    intervalMonths: z.number().int().positive().max(1200).optional(),
    safetyLevel: SafetyLevel,
    appliesTo: z.array(VehicleType).min(1),
    notes: z.string().trim().min(1).max(500),
  })
  .strict()
  .refine((item) => item.intervalKm !== undefined || item.intervalMonths !== undefined, {
    message: 'Set a distance interval, a time interval, or both',
  });

export const KnowledgeFile = z
  .object({
    schemaVersion: z.literal(1),
    label: z.literal("Generic, check your owner's manual"),
    license: z.literal('CC-BY-4.0'),
    attribution: z.string().min(1),
    items: z.array(KnowledgeItem).min(1),
  })
  .strict()
  .refine((file) => new Set(file.items.map((i) => i.key)).size === file.items.length, {
    message: 'Item keys must be unique',
    path: ['items'],
  });

export type KnowledgeItem = z.infer<typeof KnowledgeItem>;
export type KnowledgeFile = z.infer<typeof KnowledgeFile>;

/** The bundled generic schedules, validated when first imported. */
export const genericSchedules: KnowledgeFile = KnowledgeFile.parse(data);

/** The raw JSON, for the validation script. */
export const rawGenericSchedules: unknown = data;

/** Turns the generic schedule into editable service items for one vehicle. */
export function createDefaultServiceItems(vehicleId: string, type: VehicleType): ServiceItem[] {
  return genericSchedules.items
    .filter((item) => item.appliesTo.includes(type))
    .map((item) => ({
      id: `${vehicleId}:${item.key}`,
      vehicleId,
      name: item.name,
      category: item.category,
      ...(item.intervalKm !== undefined && { intervalKm: item.intervalKm }),
      ...(item.intervalMonths !== undefined && { intervalMonths: item.intervalMonths }),
      notes: item.notes,
      applicable: true,
      genericDefault: true,
      safetyLevel: item.safetyLevel,
    }));
}

export * from './mixups.ts';
export * from './explainers.ts';
