import type {
  AppSettings,
  OdometerReading,
  ServiceItem,
  ServiceRecord,
  Vehicle,
} from '@tsugi/schema';
import Dexie, { type EntityTable } from 'dexie';

export interface SettingsRow extends AppSettings {
  key: 'app';
}

/** On-device storage (IndexedDB). Nothing here is ever sent anywhere. */
export class TsugiDb extends Dexie {
  declare vehicles: EntityTable<Vehicle, 'id'>;
  declare serviceItems: EntityTable<ServiceItem, 'id'>;
  declare serviceRecords: EntityTable<ServiceRecord, 'id'>;
  declare odometerReadings: EntityTable<OdometerReading, 'id'>;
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
  }
}

export const db = new TsugiDb();
