import { type ScheduleEntry, computeSchedule, latestOdometerKm } from '@tsugi/scheduler';
import {
  type AppSettings,
  DEFAULT_SETTINGS,
  type OdometerReading,
  type ServiceItem,
  type ServiceRecord,
  type Vehicle,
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
}

/** Everything stored for one vehicle. `null` when the vehicle does not exist. */
export function useVehicleData(id: string): VehicleData | null | undefined {
  return useLiveQuery(async () => {
    const vehicle = await db.vehicles.get(id);
    if (!vehicle) return null;
    const [items, records, readings] = await Promise.all([
      db.serviceItems.where('vehicleId').equals(id).toArray(),
      db.serviceRecords.where('vehicleId').equals(id).toArray(),
      db.odometerReadings.where('vehicleId').equals(id).toArray(),
    ]);
    return { vehicle, items, records, readings };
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
