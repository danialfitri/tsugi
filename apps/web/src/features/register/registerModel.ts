import {
  type PressureUnit,
  type QuantityUnit,
  type RegisterCategory,
  type Vehicle,
  defaultUnitFor,
  psiToKpa,
} from '@tsugi/schema';
import { fromDisplayDistance, newId, parseOptionalNumber, todayIso } from '../../lib/format.ts';

export type RegisterValues = Record<
  | 'category'
  | 'brand'
  | 'product'
  | 'spec'
  | 'quantity'
  | 'unit'
  | 'cost'
  | 'date'
  | 'odometer'
  | 'performedBy'
  | 'manualValue'
  | 'notes'
  | 'tyreSize'
  | 'tyreDot'
  | 'pressureFront'
  | 'pressureRear'
  | 'tyrePosition'
  | 'rotated',
  string
>;

export function initialRegisterValues(category: RegisterCategory, odometer: string) {
  return {
    category,
    brand: '',
    product: '',
    spec: '',
    quantity: '',
    unit: defaultUnitFor(category),
    cost: '',
    date: todayIso(),
    odometer,
    performedBy: '',
    manualValue: '',
    notes: '',
    tyreSize: '',
    tyreDot: '',
    pressureFront: '',
    pressureRear: '',
    tyrePosition: '',
    rotated: '',
  } satisfies RegisterValues;
}

/** A pressure typed in the user's unit, converted to kPa for storage. */
export function toKpa(value: number | undefined, unit: PressureUnit): number | undefined {
  if (value === undefined || Number.isNaN(value)) return value;
  if (unit === 'psi') return psiToKpa(value);
  return unit === 'bar' ? value * 100 : value;
}

const text = (value: string) => value.trim() || undefined;

function tyreInput(values: RegisterValues, pressureUnit: PressureUnit) {
  if (values.category !== 'tyres') return {};
  const tyre = {
    size: text(values.tyreSize),
    dotCode: text(values.tyreDot),
    pressureFrontKpa: toKpa(parseOptionalNumber(values.pressureFront), pressureUnit),
    pressureRearKpa: toKpa(parseOptionalNumber(values.pressureRear), pressureUnit),
    position: text(values.tyrePosition),
    rotated: values.rotated === 'yes',
  };
  return { tyre: Object.fromEntries(Object.entries(tyre).filter(([, v]) => v !== undefined)) };
}

function optionalFields(values: RegisterValues, currency: string) {
  const quantity = parseOptionalNumber(values.quantity);
  const cost = parseOptionalNumber(values.cost);
  return {
    ...(quantity !== undefined && { quantity, unit: values.unit as QuantityUnit }),
    ...(cost !== undefined && { cost, currency }),
    ...(text(values.performedBy) && { performedBy: text(values.performedBy) }),
    ...(text(values.manualValue) && { manualValue: text(values.manualValue) }),
  };
}

export interface RegisterContext {
  vehicle: Vehicle;
  currency: string;
  pressureUnit: PressureUnit;
  attachments: { id: string; name: string; mimeType: string }[];
}

/** Turns the form's text values into input for the RegisterEntry schema. */
export function registerInput(values: RegisterValues, ctx: RegisterContext): unknown {
  const odometer = parseOptionalNumber(values.odometer);
  return {
    id: newId(),
    vehicleId: ctx.vehicle.id,
    category: values.category,
    brand: values.brand,
    product: values.product,
    spec: values.spec,
    date: values.date,
    odometerKm:
      odometer === undefined
        ? undefined
        : fromDisplayDistance(odometer, ctx.vehicle.odometerUnitPreference),
    notes: values.notes,
    attachments: ctx.attachments,
    ...optionalFields(values, ctx.currency),
    ...tyreInput(values, ctx.pressureUnit),
  };
}
