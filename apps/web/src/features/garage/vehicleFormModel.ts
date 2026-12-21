import type { DistanceUnit, Vehicle, VehicleType } from '@tsugi/schema';
import {
  fromDisplayDistance,
  newId,
  parseOptionalNumber,
  toDisplayDistance,
  todayIso,
} from '../../lib/format.ts';

export type VehicleFormValues = {
  type: VehicleType;
  make: string;
  model: string;
  year: string;
  engine: string;
  fuel: string;
  unit: DistanceUnit;
  startOdometer: string;
  startDate: string;
  plate: string;
  vin: string;
};

function blankValues(unit: DistanceUnit): VehicleFormValues {
  return {
    type: 'car',
    make: '',
    model: '',
    year: '',
    engine: '',
    fuel: '',
    unit,
    startOdometer: '',
    startDate: todayIso(),
    plate: '',
    vin: '',
  };
}

function valuesFromVehicle(vehicle: Vehicle): VehicleFormValues {
  const unit = vehicle.odometerUnitPreference;
  return {
    type: vehicle.type,
    make: vehicle.make,
    model: vehicle.model,
    year: String(vehicle.year),
    engine: vehicle.engine,
    fuel: vehicle.fuel,
    unit,
    startOdometer: String(toDisplayDistance(vehicle.baseline.odometerKm, unit)),
    startDate: vehicle.baseline.date,
    plate: vehicle.private.plate ?? '',
    vin: vehicle.private.vin ?? '',
  };
}

export function initialVehicleValues(
  vehicle: Vehicle | undefined,
  defaultUnit: DistanceUnit,
): VehicleFormValues {
  return vehicle ? valuesFromVehicle(vehicle) : blankValues(defaultUnit);
}

const optionalText = (text: string) => (text.trim() === '' ? undefined : text.trim());

/** Turns form text into the shape @tsugi/schema validates. Numbers are converted to km. */
export function vehicleInputFromValues(values: VehicleFormValues, id = newId()): unknown {
  const odometer = parseOptionalNumber(values.startOdometer);
  const plate = optionalText(values.plate);
  const vin = optionalText(values.vin);
  return {
    id,
    type: values.type,
    make: values.make,
    model: values.model,
    year: parseOptionalNumber(values.year),
    engine: values.engine,
    fuel: values.fuel,
    odometerUnitPreference: values.unit,
    baseline: {
      date: values.startDate,
      odometerKm: odometer === undefined ? undefined : fromDisplayDistance(odometer, values.unit),
    },
    private: { ...(plate && { plate }), ...(vin && { vin: vin.toUpperCase() }) },
  };
}
