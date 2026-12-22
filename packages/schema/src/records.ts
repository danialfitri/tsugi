import { z } from 'zod';
import { RedFlagAnswer } from './redflags.ts';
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

/** When a symptom shows up. Helps a mechanic reproduce it. */
export const IssueCondition = z.enum([
  'cold-start',
  'warm-engine',
  'idle',
  'accelerating',
  'braking',
  'turning',
  'low-speed',
  'highway',
  'bumps',
  'rain',
  'after-refuelling',
  'all-the-time',
]);

export const IssueTimelineEntry = z.object({
  date: IsoDate,
  note: z.string().trim().min(1).max(2000),
});

/** A fault code as read from the car, for example P0301. */
export const DtcCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[PBCU][0-9A-F]{4}$/, 'Use a five-character code such as P0301');

export const Issue = z.object({
  id: Id,
  vehicleId: Id,
  title: z.string().trim().min(1).max(120),
  symptoms: z.string().trim().min(1).max(10_000),
  conditions: z.array(IssueCondition).default([]),
  /** When the user first noticed it. */
  startedOn: IsoDate.optional(),
  /** What has been tried so far, in the user's words. */
  tried: z.string().max(5000).default(''),
  notes: Notes,
  dtcCodes: z.array(DtcCode).default([]),
  timeline: z.array(IssueTimelineEntry).default([]),
  status: IssueStatus.default('open'),
  createdAt: IsoDateTime,
  photos: z.array(LocalFileRef).default([]),
  /** The latest answer to the red-flag check. Missing on issues saved before it existed. */
  redFlags: RedFlagAnswer.optional(),
});

export type OdometerReading = z.infer<typeof OdometerReading>;
export type SafetyLevel = z.infer<typeof SafetyLevel>;
export type ServiceItem = z.infer<typeof ServiceItem>;
export type ServiceRecord = z.infer<typeof ServiceRecord>;
export type IssueStatus = z.infer<typeof IssueStatus>;
export type IssueCondition = z.infer<typeof IssueCondition>;
export type IssueTimelineEntry = z.infer<typeof IssueTimelineEntry>;
export type Issue = z.infer<typeof Issue>;
