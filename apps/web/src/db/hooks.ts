import { type ScheduleEntry, computeSchedule, latestOdometerKm } from '@tsugi/scheduler';
import {
  type AppSettings,
  DEFAULT_SETTINGS,
  type Issue,
  type OdometerReading,
  type RegisterEntry,
  type ServiceItem,
  type ServiceRecord,
  type Vehicle,
  type WeeklyCheck,
} from '@tsugi/schema';
import { useLiveQuery } from 'dexie-react-hooks';
import { todayIso } from '../lib/format.ts';
import { db } from './db.ts';
import { getSettings } from './repo.ts';

export function useVehicles(): Vehicle[] | undefined {
  return useLiveQuery(() => db.vehicles.toArray(), []);
}

export function useSettings(): AppSettings {
  return useLiveQuery(getSettings, []) ?? DEFAULT_SETTINGS;
}

export interface VehicleData {
  vehicle: Vehicle;
  items: ServiceItem[];
  records: ServiceRecord[];
  readings: OdometerReading[];
  registerEntries: RegisterEntry[];
  weeklyChecks: WeeklyCheck[];
  issues: Issue[];
}

/** Everything stored for one vehicle. `null` when the vehicle does not exist. */
export function useVehicleData(id: string): VehicleData | null | undefined {
  return useLiveQuery(async () => {
    const vehicle = await db.vehicles.get(id);
    if (!vehicle) return null;
    const where = { vehicleId: id };
    const [items, records, readings, registerEntries, weeklyChecks, issues] = await Promise.all([
      db.serviceItems.where(where).toArray(),
      db.serviceRecords.where(where).toArray(),
      db.odometerReadings.where(where).toArray(),
      db.registerEntries.where(where).toArray(),
      db.weeklyChecks.where(where).toArray(),
      db.issues.where(where).toArray(),
    ]);
    return { vehicle, items, records, readings, registerEntries, weeklyChecks, issues };
  }, [id]);
}

export interface VehicleSchedule {
  currentKm: number;
  entries: ScheduleEntry[];
}

/** The "what's due next" list, worked out by @tsugi/scheduler. */
export function scheduleFor(data: VehicleData, today = todayIso()): VehicleSchedule {
  const { vehicle, items, records, readings } = data;
  const currentKm = latestOdometerKm(vehicle.baseline, readings, records);
  const entries = computeSchedule({
    items,
    records,
    baseline: vehicle.baseline,
    currentOdometerKm: currentKm,
    today,
    distanceUnit: vehicle.odometerUnitPreference,
  });
  return { currentKm, entries };
}
