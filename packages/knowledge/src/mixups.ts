import type { RegisterCategory } from '@tsugi/schema';

export type MixupSeverity = 'danger' | 'caution';

export interface MixupWarning {
  key: string;
  severity: MixupSeverity;
  message: string;
}

/** Everything the register is told about one fill or fitting. */
export interface MixupInput {
  category: RegisterCategory;
  spec: string;
  /** Specs of earlier entries in the same category for this vehicle, newest first. */
  previousSpecs: string[];
}

type BrakeFamily = 'silicone' | 'glycol' | 'mineral';

/** DOT 5 is silicone; DOT 3, 4 and 5.1 are glycol; LHM and "mineral" are mineral oil. */
export function brakeFluidFamily(spec: string): BrakeFamily | null {
  const text = spec.toLowerCase();
  if (/\b(lhm|mineral)\b/.test(text)) return 'mineral';
  if (/dot\s*5(?!\s*\.\s*1)\b/.test(text) || /silicone/.test(text)) return 'silicone';
  if (/dot\s*(3|4|5\s*\.\s*1)\b/.test(text) || /glycol/.test(text)) return 'glycol';
  return null;
}

function refrigerant(spec: string): string | null {
  const match = /r\s*-?\s*(134a|1234yf|744|12)\b/i.exec(spec);
  return match?.[1]?.toLowerCase() ?? null;
}

function gearboxFluid(spec: string): string | null {
  const text = spec.toLowerCase();
  if (/\bcvt\b/.test(text)) return 'cvt';
  if (/\bdct\b|dual[- ]clutch/.test(text)) return 'dct';
  if (/\batf\b|automatic/.test(text)) return 'atf';
  if (/\bgl-?[45]\b|gear oil|manual/.test(text)) return 'gear-oil';
  return null;
}

function differs<T>(current: T | null, previous: (T | null)[]): boolean {
  return current !== null && previous.some((p) => p !== null && p !== current);
}

function brakeWarnings(spec: string, previous: string[]): MixupWarning[] {
  const family = brakeFluidFamily(spec);
  const warnings: MixupWarning[] = [];
  if (differs(family, previous.map(brakeFluidFamily))) {
    warnings.push({
      key: 'brake-family-mix',
      severity: 'danger',
      message:
        'This brake fluid is a different family from what was used before. Silicone (DOT 5), glycol (DOT 3, 4, 5.1) and mineral fluids must never be mixed: it can damage seals and cause brake failure. Do not drive; have a professional flush and refill the system.',
    });
  }
  if (family === 'silicone') {
    warnings.push({
      key: 'brake-dot5',
      severity: 'danger',
      message:
        'DOT 5 is silicone-based. Most cars use glycol fluid (DOT 3, 4 or 5.1), and DOT 5 is not interchangeable with them despite the similar name. Only use it if the owner’s manual or the cap says DOT 5.',
    });
  }
  return warnings;
}

function refrigerantWarnings(spec: string, previous: string[]): MixupWarning[] {
  if (!differs(refrigerant(spec), previous.map(refrigerant))) return [];
  return [
    {
      key: 'refrigerant-mix',
      severity: 'danger',
      message:
        'This refrigerant type is different from the one recorded before. A/C refrigerants are not interchangeable and must not be mixed. A/C work needs certified equipment; use a qualified technician.',
    },
  ];
}

function gearboxWarnings(spec: string, previous: string[]): MixupWarning[] {
  if (!differs(gearboxFluid(spec), previous.map(gearboxFluid))) return [];
  return [
    {
      key: 'gearbox-mix',
      severity: 'danger',
      message:
        'This gearbox fluid looks like a different kind (for example CVT fluid, ATF or manual gear oil) from what was used before. The wrong kind can damage a gearbox quickly. Check the owner’s manual before driving.',
    },
  ];
}

function changedSpecCaution(key: string, what: string) {
  return (spec: string, previous: string[]): MixupWarning[] => {
    const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
    const last = previous.find((p) => norm(p) !== '');
    if (!spec.trim() || last === undefined || norm(last) === norm(spec)) return [];
    return [
      {
        key,
        severity: 'caution',
        message: `This ${what} has a different type from the last one recorded. Types can react badly when mixed. Use what the owner’s manual says, or have the system flushed first.`,
      },
    ];
  };
}

const RULES: Partial<
  Record<RegisterCategory, (spec: string, previous: string[]) => MixupWarning[]>
> = {
  'brake-fluid': brakeWarnings,
  'ac-refrigerant': refrigerantWarnings,
  transmission: gearboxWarnings,
  coolant: changedSpecCaution('coolant-mix', 'coolant'),
  'power-steering': changedSpecCaution('steering-mix', 'power steering fluid'),
};

/**
 * Warns about known dangerous mix-ups. It never says a product is right for the car: only the
 * owner's manual can say that.
 */
export function checkMixups(input: MixupInput): MixupWarning[] {
  const rule = RULES[input.category];
  return rule ? rule(input.spec, input.previousSpecs) : [];
}
