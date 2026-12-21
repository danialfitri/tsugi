/** Minimal valid inputs, reused across tests. Each test overrides only what it checks. */
export const vehicleInput = {
  id: 'v1',
  type: 'car',
  make: 'Example Motors',
  model: 'Hatch',
  year: 2019,
  baseline: { date: '2026-01-15', odometerKm: 42_000 },
};

export const serviceItemInput = {
  id: 's1',
  vehicleId: 'v1',
  name: 'Engine oil and filter',
  category: 'engine',
  intervalKm: 10_000,
  intervalMonths: 6,
};

export const serviceRecordInput = {
  id: 'r1',
  vehicleId: 'v1',
  itemId: 's1',
  date: '2026-06-01',
  odometerKm: 48_500,
};

export const fluidInput = {
  id: 'f1',
  vehicleId: 'v1',
  type: 'engine-oil',
  quantity: 3.5,
  unit: 'litres',
  date: '2026-06-01',
  odometerKm: 48_500,
};

export const issueInput = {
  id: 'i1',
  vehicleId: 'v1',
  title: 'Squeak when braking',
  symptoms: 'High-pitched squeak from the front left at low speed.',
  createdAt: '2026-12-01T08:30:00Z',
};

export const odometerInput = { id: 'o1', vehicleId: 'v1', date: '2026-12-01', odometerKm: 51_200 };
