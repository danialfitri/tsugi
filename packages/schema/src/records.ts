import { z } from 'zod';
import { Id, IsoDate, IsoDateTime, Kilometres, LocalFileRef, Notes } from './common.ts';

export const OdometerReading = z.object({
  id: Id,
  vehicleId: Id,
  date: IsoDate,
  odometerKm: Kilometres,
});

export const SafetyLevel = z.enum(['diy-ok', 'professional-recommended']);

export const ServiceItem = z
  .object({
    id: Id,
    vehicleId: Id,
    name: z.string().trim().min(1).max(100),
    category: z.string().trim().min(1).max(60),
    intervalKm: z.number().finite().positive().optional(),
    intervalMonths: z.number().int().positive().max(1200).optional(),
    notes: Notes,
    applicable: z.boolean().default(true),
    genericDefault: z.boolean().default(false),
    safetyLevel: SafetyLevel.default('diy-ok'),
  })
  .refine((item) => item.intervalKm !== undefined || item.intervalMonths !== undefined, {
    message: 'Set a distance interval, a time interval, or both',
    path: ['intervalKm'],
  });

export const CurrencyCode = z
  .string()
  .regex(/^[A-Z]{3}$/, 'Use a three-letter currency code such as MYR or USD');

export const ServiceRecord = z.object({
  id: Id,
  vehicleId: Id,
  itemId: Id,
  date: IsoDate,
  odometerKm: Kilometres,
  cost: z.number().finite().nonnegative().optional(),
  currency: CurrencyCode.optional(),
  performedBy: z.string().trim().min(1).max(100).optional(),
  notes: Notes,
  attachments: z.array(LocalFileRef).default([]),
});

export const IssueStatus = z.enum(['open', 'monitoring', 'resolved']);

export const Issue = z.object({
  id: Id,
  vehicleId: Id,
  title: z.string().trim().min(1).max(120),
  symptoms: z.string().trim().min(1).max(10_000),
  status: IssueStatus.default('open'),
  createdAt: IsoDateTime,
  photos: z.array(LocalFileRef).default([]),
});

export type OdometerReading = z.infer<typeof OdometerReading>;
export type SafetyLevel = z.infer<typeof SafetyLevel>;
export type ServiceItem = z.infer<typeof ServiceItem>;
export type ServiceRecord = z.infer<typeof ServiceRecord>;
export type IssueStatus = z.infer<typeof IssueStatus>;
export type Issue = z.infer<typeof Issue>;
