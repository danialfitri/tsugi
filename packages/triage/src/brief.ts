import type { Issue, RegisterEntry, ServiceItem, ServiceRecord, Vehicle } from '@tsugi/schema';
import type { ProfessionalArea } from './rules.ts';
import { redFlagLabel } from './redflags.ts';
import type { TriageResult } from './triage.ts';

export const HIDDEN = 'Hidden';

export interface BriefFormatters {
  date: (iso: string) => string;
  distance: (km: number) => string;
  condition: (key: string) => string;
  category: (key: string) => string;
  /** A short description of a fault code, if known. */
  code: (code: string) => string | undefined;
}

export interface BriefInput {
  vehicle: Vehicle;
  currentKm: number;
  issue: Issue;
  triage: TriageResult;
  items: ServiceItem[];
  records: ServiceRecord[];
  registerEntries: RegisterEntry[];
  /** Show plate, VIN and names. Off by default. */
  showPrivate?: boolean;
  today: string;
  format: BriefFormatters;
}

export interface BriefLine {
  label: string;
  value: string;
}

export interface MechanicBrief {
  title: string;
  date: string;
  urgency: string;
  /** The owner's answer to the danger-sign check. */
  safetyCheck: string;
  vehicle: BriefLine[];
  symptoms: BriefLine[];
  timeline: BriefLine[];
  codes: BriefLine[];
  history: BriefLine[];
  fluids: BriefLine[];
  possibilities: string[];
  questions: string[];
  disclaimer: string;
}

export const BRIEF_DISCLAIMER =
  'These are possibilities to investigate, not instructions to replace parts. Please have a qualified mechanic confirm the cause before any work.';

const BASE_QUESTIONS = [
  'What did you find, and how sure are you of the cause?',
  'Is it safe to drive until it is repaired?',
  'What needs fixing now, and what can wait?',
  'Can you tell me the cost before doing any extra work?',
  'Can I see the old parts that were replaced?',
];

const AREA_QUESTIONS: Record<ProfessionalArea, string> = {
  brakes:
    'How much wear is left on the brake pads and discs, and what is the brake fluid condition?',
  tyres: 'What is the tread depth and age of each tyre, and is there any damage?',
  steering: 'Which steering part is at fault, and is it safe to steer in the meantime?',
  suspension: 'Which suspension or driveshaft parts are worn, and how urgent is each?',
  fuel: 'Where is the fuel coming from, and is the vehicle safe to keep?',
  'high-voltage':
    'Is the high-voltage system safe, and is the work done by a technician trained for it?',
  airbags:
    'Which part of the airbag system is at fault, and will the airbags work until it is fixed?',
};

/** The danger-sign answer in words, for the mechanic. */
export function safetyCheckText(triage: TriageResult): string {
  switch (triage.redFlagStatus) {
    case 'flagged':
      return `Danger signs reported: ${triage.flagged.map(redFlagLabel).join('; ')}.`;
    case 'none':
      return 'Owner reported none of the listed danger signs.';
    case 'unsure':
      return 'Owner was not sure whether any danger sign is present.';
    default:
      return 'The danger-sign check was not answered.';
  }
}

const line = (label: string, value: string | undefined): BriefLine[] =>
  value ? [{ label, value }] : [];

function vehicleLines({ vehicle, currentKm, showPrivate, format }: BriefInput): BriefLine[] {
  const plate = vehicle.private.plate && (showPrivate ? vehicle.private.plate : HIDDEN);
  const vin = vehicle.private.vin && (showPrivate ? vehicle.private.vin : HIDDEN);
  return [
    ...line('Vehicle', `${vehicle.year} ${vehicle.make} ${vehicle.model}`),
    ...line('Engine', vehicle.engine),
    ...line('Fuel', vehicle.fuel),
    ...line('Odometer', format.distance(currentKm)),
    ...line('Plate', plate),
    ...line('VIN', vin),
  ];
}

function symptomLines({ issue, format }: BriefInput): BriefLine[] {
  return [
    ...line('What happens', issue.symptoms),
    ...line('When', issue.conditions.map(format.condition).join(', ')),
    ...line('First noticed', issue.startedOn && format.date(issue.startedOn)),
    ...line('Already tried', issue.tried.trim()),
    ...line('Notes', issue.notes.trim()),
  ];
}

function historyLines(input: BriefInput): BriefLine[] {
  const names = new Map(input.items.map((i) => [i.id, i.name]));
  return [...input.records]
    .sort((a, b) => b.date.localeCompare(a.date) || b.odometerKm - a.odometerKm)
    .slice(0, 8)
    .map((r) => {
      const who = r.performedBy && (input.showPrivate ? r.performedBy : HIDDEN);
      const value = [names.get(r.itemId) ?? 'Service', input.format.distance(r.odometerKm), who];
      return { label: input.format.date(r.date), value: value.filter(Boolean).join(' · ') };
    });
}

function fluidLines({ registerEntries, format }: BriefInput): BriefLine[] {
  const latest = new Map<string, RegisterEntry>();
  const sorted = [...registerEntries].sort((a, b) => b.date.localeCompare(a.date));
  for (const e of sorted) if (!latest.has(e.category)) latest.set(e.category, e);
  return [...latest.values()].map((e) => ({
    label: format.category(e.category),
    value: [[e.brand, e.product, e.spec].filter(Boolean).join(' '), format.date(e.date)]
      .filter(Boolean)
      .join(' · '),
  }));
}

/** Builds a one-page summary to hand to a mechanic. Private details are hidden by default. */
export function buildMechanicBrief(input: BriefInput): MechanicBrief {
  const { issue, triage, format } = input;
  return {
    title: issue.title,
    date: format.date(input.today),
    urgency: triage.headline,
    safetyCheck: safetyCheckText(triage),
    vehicle: vehicleLines(input),
    symptoms: symptomLines(input),
    timeline: issue.timeline.map((t) => ({ label: format.date(t.date), value: t.note })),
    codes: issue.dtcCodes.map((c) => ({ label: c, value: format.code(c) ?? 'No description' })),
    history: historyLines(input),
    fluids: fluidLines(input),
    possibilities: triage.possibilities.map((p) =>
      p.confidence === 'common' ? `${p.text} (a common cause)` : `${p.text} (possible)`,
    ),
    questions: [...BASE_QUESTIONS, ...triage.professionalAreas.map((a) => AREA_QUESTIONS[a])],
    disclaimer: BRIEF_DISCLAIMER,
  };
}

function section(heading: string, lines: string[]): string[] {
  return lines.length > 0 ? ['', heading.toUpperCase(), ...lines] : [];
}

const pairs = (lines: BriefLine[]) => lines.map((l) => `${l.label}: ${l.value}`);

/** The brief as plain text, for pasting into a messaging app. */
export function briefToText(brief: MechanicBrief): string {
  return [
    `Mechanic brief: ${brief.title}`,
    brief.date,
    '',
    brief.urgency,
    brief.safetyCheck,
    ...section('Vehicle', pairs(brief.vehicle)),
    ...section('Symptoms', pairs(brief.symptoms)),
    ...section('Timeline', pairs(brief.timeline)),
    ...section('Fault codes', pairs(brief.codes)),
    ...section('Recent service history', pairs(brief.history)),
    ...section('Fluids and parts (latest)', pairs(brief.fluids)),
    ...section(
      'Possibilities to investigate',
      brief.possibilities.map((p) => `- ${p}`),
    ),
    ...section(
      'Questions to ask',
      brief.questions.map((q) => `- ${q}`),
    ),
    '',
    brief.disclaimer,
  ].join('\n');
}
