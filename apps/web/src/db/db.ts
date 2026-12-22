import type {
  AppSettings,
  Issue,
  OdometerReading,
  PhotoMeta,
  RegisterEntry,
  ServiceItem,
  ServiceRecord,
  Vehicle,
  WeeklyCheck,
} from '@tsugi/schema';
import Dexie, { type EntityTable } from 'dexie';

export interface SettingsRow extends AppSettings {
  key: 'app';
}

/** A stored photo: its details plus the re-encoded image bytes. */
export interface PhotoRow extends PhotoMeta {
  data: ArrayBuffer;
}

/** On-device storage (IndexedDB). Nothing here is ever sent anywhere. */
export class TsugiDb extends Dexie {
  declare vehicles: EntityTable<Vehicle, 'id'>;
  declare serviceItems: EntityTable<ServiceItem, 'id'>;
  declare serviceRecords: EntityTable<ServiceRecord, 'id'>;
  declare odometerReadings: EntityTable<OdometerReading, 'id'>;
  declare registerEntries: EntityTable<RegisterEntry, 'id'>;
  declare weeklyChecks: EntityTable<WeeklyCheck, 'id'>;
  declare issues: EntityTable<Issue, 'id'>;
  declare photos: EntityTable<PhotoRow, 'id'>;
  declare settings: EntityTable<SettingsRow, 'key'>;

  constructor(name = 'tsugi') {
    super(name);
    this.version(1).stores({
      vehicles: 'id',
      serviceItems: 'id, vehicleId',
      serviceRecords: 'id, vehicleId, itemId',
      odometerReadings: 'id, vehicleId',
      settings: 'key',
    });
    this.version(2).stores({
      registerEntries: 'id, vehicleId, category',
      weeklyChecks: 'id, vehicleId',
      issues: 'id, vehicleId',
      photos: 'id, vehicleId',
    });
  }

  /** Every table that holds rows belonging to one vehicle. */
  vehicleTables() {
    return [
      this.serviceItems,
      this.serviceRecords,
      this.odometerReadings,
      this.registerEntries,
      this.weeklyChecks,
      this.issues,
      this.photos,
    ];
  }
}

export const db = new TsugiDb();
