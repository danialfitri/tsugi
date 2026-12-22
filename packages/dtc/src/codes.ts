/**
 * Common generic fault codes, described in Tsugi's own words. This list was written for Tsugi
 * and is not copied from any published table. A code is only included when its general meaning
 * is well established; when in doubt it is left out. Manufacturer-specific codes are never
 * listed, because their meaning depends on the maker.
 */

export type DtcSeriousness = 'stop' | 'soon' | 'monitor';

export interface DtcEntry {
  code: string;
  title: string;
  seriousness: DtcSeriousness;
  note?: string;
}

const hex = (n: number) => n.toString(16).toUpperCase().padStart(4, '0');
const code = (start: string, offset: number) => `P${hex(parseInt(start.slice(1), 16) + offset)}`;

const entry = (c: string, title: string, seriousness: DtcSeriousness = 'soon', note?: string) => ({
  code: c,
  title,
  seriousness,
  ...(note !== undefined && { note }),
});

/** Five codes in a row for one sensor: circuit, range, low, high, intermittent. */
function sensorFamily(start: string, sensor: string, count = 5): DtcEntry[] {
  const faults = [
    'circuit fault',
    'reading out of the expected range',
    'signal too low',
    'signal too high',
    'signal comes and goes',
  ];
  return faults.slice(0, count).map((fault, i) => entry(code(start, i), `${sensor}: ${fault}`));
}

/** Six codes for one oxygen sensor position. */
function oxygenFamily(start: string, position: string): DtcEntry[] {
  const faults = [
    'circuit fault',
    'voltage too low',
    'voltage too high',
    'responding slowly',
    'no activity detected',
    'heater circuit fault',
  ];
  return faults.map((fault, i) =>
    entry(code(start, i), `Oxygen sensor (${position}): ${fault}`, 'soon'),
  );
}

const MISFIRE_NOTE =
  'If the check engine light flashes, slow down and stop safely: unburned fuel can overheat the catalytic converter.';

function misfires(): DtcEntry[] {
  const list = [
    entry('P0300', 'Random or multiple cylinder misfire detected', 'soon', MISFIRE_NOTE),
  ];
  for (let n = 1; n <= 8; n++) {
    list.push(entry(code('P0300', n), `Misfire detected in cylinder ${n}`, 'soon', MISFIRE_NOTE));
  }
  return list;
}

function injectors(): DtcEntry[] {
  const list = [entry('P0200', 'Fuel injector circuit fault')];
  for (let n = 1; n <= 8; n++)
    list.push(entry(code('P0200', n), `Fuel injector circuit fault, cylinder ${n}`));
  return list;
}

function ignitionCoils(): DtcEntry[] {
  return 'ABCDEFGH'
    .split('')
    .map((letter, i) =>
      entry(code('P0351', i), `Ignition coil ${letter} primary or secondary circuit fault`),
    );
}

const SENSORS: DtcEntry[] = [
  ...sensorFamily('P0100', 'Mass air flow sensor'),
  ...sensorFamily('P0105', 'Manifold pressure sensor'),
  ...sensorFamily('P0110', 'Intake air temperature sensor'),
  ...sensorFamily('P0115', 'Engine coolant temperature sensor'),
  ...sensorFamily('P0120', 'Throttle or pedal position sensor A'),
  ...sensorFamily('P0180', 'Fuel temperature sensor A'),
  ...sensorFamily('P0190', 'Fuel rail pressure sensor'),
  ...sensorFamily('P0195', 'Engine oil temperature sensor'),
  ...sensorFamily('P0220', 'Throttle or pedal position sensor B'),
  ...sensorFamily('P0235', 'Turbo or supercharger boost sensor A', 4),
  ...sensorFamily('P0325', 'Knock sensor 1 (bank 1 or single sensor)'),
  ...sensorFamily('P0330', 'Knock sensor 2 (bank 2)'),
  ...sensorFamily('P0335', 'Crankshaft position sensor A'),
  ...sensorFamily('P0340', 'Camshaft position sensor A (bank 1)'),
  ...sensorFamily('P0450', 'Evaporative system pressure sensor'),
  ...sensorFamily('P0460', 'Fuel level sensor A'),
  ...sensorFamily('P0520', 'Engine oil pressure sensor or switch', 4),
  ...sensorFamily('P0530', 'A/C refrigerant pressure sensor A', 4),
  ...sensorFamily('P0710', 'Transmission fluid temperature sensor A'),
];

const OXYGEN: DtcEntry[] = [
  ...oxygenFamily('P0130', 'bank 1, sensor 1'),
  ...oxygenFamily('P0136', 'bank 1, sensor 2'),
  ...oxygenFamily('P0150', 'bank 2, sensor 1'),
  ...oxygenFamily('P0156', 'bank 2, sensor 2'),
];

const OTHERS: DtcEntry[] = [
  entry('P0010', 'Intake camshaft position actuator circuit (bank 1)'),
  entry('P0011', 'Intake camshaft timing too far advanced or system performance (bank 1)'),
  entry('P0012', 'Intake camshaft timing too far retarded (bank 1)'),
  entry('P0013', 'Exhaust camshaft position actuator circuit (bank 1)'),
  entry('P0014', 'Exhaust camshaft timing too far advanced or system performance (bank 1)'),
  entry('P0016', 'Crankshaft and camshaft positions do not agree (bank 1, sensor A)'),
  entry('P0017', 'Crankshaft and camshaft positions do not agree (bank 1, sensor B)'),
  entry('P0020', 'Intake camshaft position actuator circuit (bank 2)'),
  entry('P0030', 'Oxygen sensor heater control circuit (bank 1, sensor 1)'),
  entry('P0036', 'Oxygen sensor heater control circuit (bank 1, sensor 2)'),
  entry('P0087', 'Fuel rail or system pressure too low'),
  entry('P0088', 'Fuel rail or system pressure too high'),
  entry('P0125', 'Engine takes too long to warm up enough for closed-loop fuel control'),
  entry(
    'P0128',
    'Coolant temperature stays below the thermostat’s regulating temperature',
    'monitor',
  ),
  entry('P0171', 'Engine running too lean (bank 1)'),
  entry('P0172', 'Engine running too rich (bank 1)'),
  entry('P0174', 'Engine running too lean (bank 2)'),
  entry('P0175', 'Engine running too rich (bank 2)'),
  entry(
    'P0217',
    'Engine overheating condition',
    'stop',
    'Stop safely and switch off. Do not open the coolant cap while hot.',
  ),
  entry('P0230', 'Fuel pump primary circuit fault'),
  entry('P0234', 'Turbo or supercharger overboost'),
  entry('P0299', 'Turbo or supercharger underboost'),
  entry('P0365', 'Camshaft position sensor B circuit (bank 1)'),
  entry('P0400', 'Exhaust gas recirculation (EGR) flow problem'),
  entry('P0401', 'Exhaust gas recirculation (EGR) flow too low'),
  entry('P0402', 'Exhaust gas recirculation (EGR) flow too high'),
  entry('P0403', 'Exhaust gas recirculation (EGR) control circuit'),
  entry('P0410', 'Secondary air injection system problem'),
  entry('P0420', 'Catalytic converter efficiency below threshold (bank 1)'),
  entry('P0430', 'Catalytic converter efficiency below threshold (bank 2)'),
  entry('P0440', 'Evaporative emission (EVAP) system problem', 'monitor'),
  entry('P0441', 'EVAP system: incorrect purge flow', 'monitor'),
  entry(
    'P0442',
    'EVAP system: small leak detected',
    'monitor',
    'A loose or worn fuel cap is a common cause.',
  ),
  entry('P0443', 'EVAP purge control valve circuit', 'monitor'),
  entry('P0446', 'EVAP vent control circuit', 'monitor'),
  entry(
    'P0455',
    'EVAP system: large leak detected',
    'monitor',
    'Check the fuel cap is fitted and clicked shut. If you smell fuel, do not drive.',
  ),
  entry('P0456', 'EVAP system: very small leak detected', 'monitor'),
  entry('P0480', 'Cooling fan 1 control circuit'),
  entry('P0500', 'Vehicle speed sensor A fault'),
  entry('P0505', 'Idle air control system problem'),
  entry('P0506', 'Idle speed lower than expected'),
  entry('P0507', 'Idle speed higher than expected'),
  entry(
    'P0524',
    'Engine oil pressure too low',
    'stop',
    'Stop safely and switch off. Driving with low oil pressure can destroy the engine.',
  ),
  entry('P0562', 'System voltage low'),
  entry('P0563', 'System voltage high'),
  entry('P0571', 'Brake switch A circuit'),
  entry('P0600', 'Communication link fault inside the engine computer'),
  entry('P0601', 'Engine computer memory checksum error'),
  entry('P0606', 'Engine computer processor fault'),
  entry('P0700', 'Transmission control system fault (ask the gearbox computer for its codes)'),
  entry('P0705', 'Transmission range (gear selector) sensor circuit'),
  entry('P0715', 'Transmission input or turbine speed sensor circuit'),
  entry('P0720', 'Transmission output speed sensor circuit'),
  entry('P0730', 'Incorrect gear ratio'),
  entry('P0731', 'Gear 1 incorrect ratio'),
  entry('P0732', 'Gear 2 incorrect ratio'),
  entry('P0733', 'Gear 3 incorrect ratio'),
  entry('P0734', 'Gear 4 incorrect ratio'),
  entry('P0740', 'Torque converter clutch circuit'),
  entry('P0741', 'Torque converter clutch stuck off or not engaging properly'),
  entry('P0750', 'Shift solenoid A fault'),
  entry('P0755', 'Shift solenoid B fault'),
  entry('P0760', 'Shift solenoid C fault'),
  entry('P2096', 'Fuel trim after the catalytic converter too lean (bank 1)'),
  entry('P2097', 'Fuel trim after the catalytic converter too rich (bank 1)'),
  entry(
    'P2135',
    'Throttle or pedal position sensors A and B disagree',
    'soon',
    'The engine may limit power. Drive gently to a safe place and get it checked.',
  ),
  entry('P2187', 'Engine running too lean at idle (bank 1)'),
  entry('P2188', 'Engine running too rich at idle (bank 1)'),
  entry('U0001', 'High-speed CAN communication bus fault'),
  entry('U0073', 'Control module communication bus A off'),
  entry('U0100', 'Lost communication with the engine computer'),
  entry('U0101', 'Lost communication with the transmission computer'),
  entry(
    'U0121',
    'Lost communication with the ABS module',
    'soon',
    'ABS may not work. Brake gently, leave extra distance and get it checked.',
  ),
  entry('U0140', 'Lost communication with the body control module'),
  entry(
    'U0151',
    'Lost communication with the airbag module',
    'soon',
    'Airbags may not work. Have a professional check it promptly.',
  ),
  entry('U0155', 'Lost communication with the instrument cluster'),
];

export const DTC_ENTRIES: DtcEntry[] = [
  ...SENSORS,
  ...OXYGEN,
  ...misfires(),
  ...injectors(),
  ...ignitionCoils(),
  ...OTHERS,
].sort((a, b) => a.code.localeCompare(b.code));
