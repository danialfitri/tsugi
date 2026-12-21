import { z } from 'zod';
import { IsoDateTime } from './common.ts';
import { FluidEntry } from './fluid.ts';
import { Issue, OdometerReading, ServiceItem, ServiceRecord } from './records.ts';
import { Vehicle, withoutPrivateDetails } from './vehicle.ts';

export const CURRENT_SCHEMA_VERSION = 1;

export const ExportData = z.object({
  vehicles: z.array(Vehicle).default([]),
  odometerReadings: z.array(OdometerReading).default([]),
  serviceItems: z.array(ServiceItem).default([]),
  serviceRecords: z.array(ServiceRecord).default([]),
  fluidEntries: z.array(FluidEntry).default([]),
  issues: z.array(Issue).default([]),
});

export const ExportEnvelope = z.object({
  schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
  exportedAt: IsoDateTime,
  data: ExportData,
});

export type ExportData = z.infer<typeof ExportData>;
export type ExportEnvelope = z.infer<typeof ExportEnvelope>;

export interface CreateExportOptions {
  /** When the export is made. Injected so the result is predictable in tests. */
  now: Date;
  /** Keep plate and VIN in the file. Off by default. */
  includePrivateDetails?: boolean;
}

/** Wraps the user's data in a versioned envelope ready to save as JSON. */
export function createExport(data: ExportData, options: CreateExportOptions): ExportEnvelope {
  const vehicles = options.includePrivateDetails
    ? data.vehicles
    : data.vehicles.map(withoutPrivateDetails);
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: options.now.toISOString(),
    data: { ...data, vehicles },
  };
}
