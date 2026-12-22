/** What each part of a five-character fault code such as P0301 tells you. */

export type DtcSystem = 'powertrain' | 'body' | 'chassis' | 'network';
export type DtcScope = 'generic' | 'manufacturer' | 'reserved';

export interface DtcAnatomy {
  code: string;
  system: DtcSystem;
  systemLabel: string;
  scope: DtcScope;
  scopeLabel: string;
  /** For generic powertrain codes starting P0: the area of the engine or gearbox. */
  area?: string;
  /** The last two characters: the specific fault within that area. */
  fault: string;
}

const SYSTEMS: Record<string, [DtcSystem, string]> = {
  P: ['powertrain', 'Powertrain: engine, gearbox and emissions'],
  B: ['body', 'Body: airbags, seats, lighting, comfort systems'],
  C: ['chassis', 'Chassis: brakes, steering, suspension'],
  U: ['network', 'Network: communication between control modules'],
};

const SCOPE_LABELS: Record<DtcScope, string> = {
  generic: 'Generic code: the meaning is shared across makers',
  manufacturer: 'Manufacturer-specific code: the meaning depends on the maker of the vehicle',
  reserved: 'Reserved range: not normally used',
};

const P0_AREAS: Record<string, string> = {
  '0': 'Fuel and air metering, and emission controls',
  '1': 'Fuel and air metering',
  '2': 'Fuel and air metering (injector circuits)',
  '3': 'Ignition system or misfire',
  '4': 'Emission controls',
  '5': 'Vehicle speed, idle control and inputs',
  '6': 'Engine computer and output circuits',
  '7': 'Transmission',
  '8': 'Transmission',
  '9': 'Transmission',
  A: 'Hybrid propulsion',
};

export const CODE_PATTERN = /^[PBCU][0-9A-F]{4}$/;

export function normaliseCode(input: string): string {
  return input.trim().toUpperCase();
}

function scopeOf(letter: string, second: string, third: string): DtcScope {
  if (letter === 'P') {
    if (second === '1') return 'manufacturer';
    if (second === '3') return ['0', '1', '2', '3'].includes(third) ? 'manufacturer' : 'generic';
    return 'generic';
  }
  if (second === '0') return 'generic';
  return second === '3' ? 'reserved' : 'manufacturer';
}

/** Explains the structure of a code. Returns null when the text is not a valid code. */
export function decodeAnatomy(input: string): DtcAnatomy | null {
  const code = normaliseCode(input);
  if (!CODE_PATTERN.test(code)) return null;
  const [letter = '', second = '', third = ''] = code;
  const [system, systemLabel] = SYSTEMS[letter] ?? ['powertrain', ''];
  const scope = scopeOf(letter, second, third);
  const area = letter === 'P' && second === '0' ? P0_AREAS[third] : undefined;
  return {
    code,
    system,
    systemLabel,
    scope,
    scopeLabel: SCOPE_LABELS[scope],
    ...(area !== undefined && { area }),
    fault: code.slice(3),
  };
}
