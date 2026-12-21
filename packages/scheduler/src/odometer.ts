interface HasOdometer {
  odometerKm: number;
}

/**
 * The vehicle's current odometer: the highest reading known from its baseline, odometer
 * updates and service records.
 */
export function latestOdometerKm(baseline: HasOdometer, ...sources: HasOdometer[][]): number {
  let highest = baseline.odometerKm;
  for (const source of sources) {
    for (const entry of source) {
      highest = Math.max(highest, entry.odometerKm);
    }
  }
  return highest;
}
