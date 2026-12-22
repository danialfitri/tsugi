import { z } from 'zod';
import { IsoDateTime } from './common.ts';
import { WeeklyCheck } from './check.ts';
import { FluidEntry } from './fluid.ts';
import { ExportedPhoto } from './photo.ts';
import { Issue, OdometerReading, ServiceItem, ServiceRecord } from './records.ts';
import { RegisterEntry } from './register.ts';
import { Vehicle, withoutPrivateDetails } from './vehicle.ts';

export const CURRENT_SCHEMA_VERSION = 2;

export const ExportData = z.object({
  vehicles: z.array(Vehicle).default([]),
  odometerReadings: z.array(OdometerReading).default([]),
  serviceItems: z.array(ServiceItem).default([]),
  serviceRecords: z.array(ServiceRecord).default([]),
  registerEntries: z.array(RegisterEntry).default([]),
  weeklyChecks: z.array(WeeklyCheck).default([]),
  issues: z.array(Issue).default([]),
  photos: z.array(ExportedPhoto).default([]),
});

export const ExportEnvelope = z.object({
  schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
  exportedAt: IsoDateTime,
  data: ExportData,
});

/** Files written by Tsugi 0.0.x. Read only, so old backups keep working. */
export const ExportEnvelopeV1 = z.object({
  schemaVersion: z.literal(1),
  exportedAt: IsoDateTime,
  data: z.object({
    vehicles: z.array(Vehicle).default([]),
    odometerReadings: z.array(OdometerReading).default([]),
    serviceItems: z.array(ServiceItem).default([]),
    serviceRecords: z.array(ServiceRecord).default([]),
    fluidEntries: z.array(FluidEntry).default([]),
    issues: z.array(Issue).default([]),
  }),
});

export type ExportData = z.infer<typeof ExportData>;
export type ExportEnvelope = z.infer<typeof ExportEnvelope>;
export type ExportEnvelopeV1 = z.infer<typeof ExportEnvelopeV1>;

function fluidToRegister(fluid: FluidEntry): RegisterEntry {
  const spec = [fluid.viscosity, fluid.spec].filter(Boolean).join(' ');
  return {
    id: fluid.id,
    vehicleId: fluid.vehicleId,
    category: fluid.type,
    brand: fluid.brand,
    product: fluid.product,
    spec,
    quantity: fluid.quantity,
    unit: fluid.unit,
    date: fluid.date,
    odometerKm: fluid.odometerKm,
    ...(fluid.manualValue !== undefined && { manualValue: fluid.manualValue }),
    notes: fluid.notes,
    attachments: [],
  };
}

/** Upgrades a version 1 export: fluid entries move into the fluids and parts register. */
export function migrateV1(v1: ExportEnvelopeV1): ExportEnvelope {
  const { fluidEntries, ...rest } = v1.data;
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: v1.exportedAt,
    data: {
      ...rest,
      registerEntries: fluidEntries.map(fluidToRegister),
      weeklyChecks: [],
      photos: [],
    },
  };
}

export interface CreateExportOptions {
  /** When the export is made. Injected so the result is predictable in tests. */
  now: Date;
  /** Keep plate, VIN and who did the work in the file. Off by default. */
  includePrivateDetails?: boolean;
  /** Keep photos in the file. Off by default, because photos can be personal and large. */
  includePhotos?: boolean;
}

/** Wraps the user's data in a versioned envelope ready to save as JSON. */
export function createExport(data: ExportData, options: CreateExportOptions): ExportEnvelope {
  const photos = options.includePhotos ? data.photos : [];
  const exported = options.includePrivateDetails ? data : withoutNames(data);
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: options.now.toISOString(),
    data: { ...exported, photos },
  };
}

function withoutPerformer<T extends { performedBy?: string | undefined }>(row: T): T {
  const { performedBy: _name, ...rest } = row;
  return rest as T;
}

/** Plate, VIN and the names of who did the work, removed. */
function withoutNames(data: ExportData): ExportData {
  return {
    ...data,
    vehicles: data.vehicles.map(withoutPrivateDetails),
    serviceRecords: data.serviceRecords.map(withoutPerformer),
    registerEntries: data.registerEntries.map(withoutPerformer),
  };
}
