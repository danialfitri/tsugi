import { createDefaultServiceItems } from '@tsugi/knowledge/schedules';
import { OdometerWentBackwardsError, latestOdometerKm } from '@tsugi/scheduler';
import {
  AppSettings,
  DEFAULT_SETTINGS,
  OdometerReading,
  ServiceItem,
  ServiceRecord,
  Vehicle,
} from '@tsugi/schema';
import { db } from './db.ts';
import { parseOrThrow } from './parse.ts';

export { InputError } from './parse.ts';

/** Adds a vehicle with the generic starting schedule. */
export async function addVehicle(input: unknown): Promise<Vehicle> {
  const vehicle = parseOrThrow(Vehicle, input);
  await db.transaction('rw', db.vehicles, db.serviceItems, async () => {
    await db.vehicles.add(vehicle);
    await db.serviceItems.bulkAdd(createDefaultServiceItems(vehicle.id, vehicle.type));
  });
  return vehicle;
}

export async function updateVehicle(input: unknown): Promise<void> {
  await db.vehicles.put(parseOrThrow(Vehicle, input));
}

/** Removes a vehicle and everything recorded for it. */
export async function deleteVehicle(id: string): Promise<void> {
  const tables = db.vehicleTables();
  await db.transaction('rw', [db.vehicles, ...tables], async () => {
    await db.vehicles.delete(id);
    for (const table of tables) await table.where('vehicleId').equals(id).delete();
  });
}

export async function currentOdometerKm(vehicleId: string): Promise<number> {
  const vehicle = await db.vehicles.get(vehicleId);
  if (!vehicle) throw new Error(`Unknown vehicle ${vehicleId}`);
  const readings = await db.odometerReadings.where('vehicleId').equals(vehicleId).toArray();
  const records = await db.serviceRecords.where('vehicleId').equals(vehicleId).toArray();
  return latestOdometerKm(vehicle.baseline, readings, records);
}

export async function addServiceRecord(input: unknown): Promise<void> {
  await db.serviceRecords.add(parseOrThrow(ServiceRecord, input));
}

/** Records a new odometer reading. Refuses a reading lower than the latest one. */
export async function addOdometerReading(input: unknown): Promise<void> {
  const reading = parseOrThrow(OdometerReading, input);
  await db.transaction('rw', db.vehicles, db.odometerReadings, db.serviceRecords, async () => {
    const current = await currentOdometerKm(reading.vehicleId);
    if (reading.odometerKm < current) {
      throw new OdometerWentBackwardsError(reading.odometerKm, current);
    }
    await db.odometerReadings.add(reading);
  });
}

export async function setItemApplicable(id: string, applicable: boolean): Promise<void> {
  await db.transaction('rw', db.serviceItems, async () => {
    const item = await db.serviceItems.get(id);
    if (!item) throw new Error(`Unknown service item ${id}`);
    await db.serviceItems.put(parseOrThrow(ServiceItem, { ...item, applicable }));
  });
}

export interface Intervals {
  intervalKm?: number | undefined;
  intervalMonths?: number | undefined;
}

/** Changes an item's intervals, for example to match the owner's manual. */
export async function updateItemIntervals(id: string, intervals: Intervals): Promise<void> {
  const item = await db.serviceItems.get(id);
  if (!item) throw new Error(`Unknown service item ${id}`);
  const { intervalKm: _km, intervalMonths: _months, ...rest } = item;
  const next = parseOrThrow(ServiceItem, {
    ...rest,
    ...(intervals.intervalKm !== undefined && { intervalKm: intervals.intervalKm }),
    ...(intervals.intervalMonths !== undefined && { intervalMonths: intervals.intervalMonths }),
    genericDefault: false,
  });
  await db.serviceItems.put(next);
}

export async function getSettings(): Promise<AppSettings> {
  const row = await db.settings.get('app');
  return row ? AppSettings.parse(row) : DEFAULT_SETTINGS;
}

export async function saveSettings(changes: Partial<AppSettings>): Promise<void> {
  const next = parseOrThrow(AppSettings, { ...(await getSettings()), ...changes });
  await db.settings.put({ key: 'app', ...next });
}

export { exportAll, importAll } from './backup.ts';

/** Saves several past services at once. Nothing is saved unless every one is valid. */
export async function addServiceRecords(inputs: unknown[]): Promise<void> {
  const records = inputs.map((input) => parseOrThrow(ServiceRecord, input));
  await db.serviceRecords.bulkAdd(records);
}
