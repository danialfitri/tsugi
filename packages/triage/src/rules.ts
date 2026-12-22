/**
 * Triage rules. Each pattern is a list of terms that must all appear in one clause. A term
 * with a space is a phrase that must appear in that order. Words use the normalised forms
 * from text.ts (for example "brake", "fuel", "overheat").
 */

export type TriageLevel = 'stop' | 'soon' | 'monitor';
export type Confidence = 'common' | 'possible';
/** Areas where Tsugi never suggests DIY steps. */
export type ProfessionalArea =
  'brakes' | 'steering' | 'airbags' | 'fuel' | 'high-voltage' | 'suspension' | 'tyres';

export interface Possibility {
  text: string;
  confidence: Confidence;
}

export interface Rule {
  id: string;
  level: TriageLevel;
  title: string;
  advice: string;
  patterns: string[][];
  /** Skip the rule when any of these words is in the same clause. */
  unless?: string[];
  area?: ProfessionalArea;
  possibilities: Possibility[];
  /** The rule alone is not enough to judge: show the follow-up questions. */
  askFollowUps?: boolean;
}

const p = (text: string, confidence: Confidence = 'possible'): Possibility => ({
  text,
  confidence,
});

const WHILE_MOVING = [
  'highway',
  'motorway',
  'lane',
  'overtake',
  'driving',
  'traffic',
  'junction',
  'bend',
  'corner',
  'roundabout',
];

const STOP_RULES: Rule[] = [
  {
    id: 'brake-failure',
    level: 'stop',
    title: 'Brakes may not be working properly',
    advice:
      'Do not drive. Weak or soft brakes can fail completely. Have the vehicle recovered to a workshop.',
    patterns: [
      ['brake', 'spongy'],
      ['brake', 'soft'],
      ['pedal', 'floor'],
      ['pedal', 'sink'],
      ['pedal', 'soft'],
      ['brake', 'not working'],
      ['brake', 'not work'],
      ['brake', 'fail'],
      ['brake', 'failure'],
      ['brake', 'weak'],
      ['no brake'],
      ['brake', 'nothing'],
      ['brake', 'no feel'],
      ['pedal', 'no feel'],
      ['pump', 'slow'],
      ['pump', 'brake'],
      ['brake', 'pump'],
      ['cannot stop'],
      ['will not stop'],
      ['not slow down'],
    ],
    area: 'brakes',
    possibilities: [
      p('Low brake fluid or a leak'),
      p('Air in the brake lines'),
      p('A failed brake component'),
    ],
  },
  {
    id: 'brake-warning',
    level: 'stop',
    title: 'Brake system warning light',
    advice: 'If the parking brake is fully released and the light stays on, stop and do not drive.',
    patterns: [
      ['brake', 'warning'],
      ['red', 'brake', 'light'],
    ],
    unless: ['abs'],
    area: 'brakes',
    possibilities: [
      p('Low brake fluid'),
      p('A fault in the brake system'),
      p('Parking brake not fully released'),
    ],
  },
  {
    id: 'steering-loss',
    level: 'stop',
    title: 'Steering problem',
    advice:
      'Do not drive. Steering that is heavy, loose or not responding can make the vehicle impossible to control.',
    patterns: [
      ['steering', 'heavy'],
      ['steering', 'hard'],
      ['lost', 'steering'],
      ['steering', 'loose'],
      ['steering', 'lock'],
      ['cannot steer'],
      ['steering', 'fail'],
      ['steering', 'not working'],
      ['barely turn'],
      ['cannot turn', 'wheel'],
      ['power steering', 'gone'],
      ['steering', 'gone'],
      ['wheel', 'straight'],
      ['steer', 'straight'],
      ['steering', 'not respond'],
      ['wheel', 'not respond'],
      ['lost control'],
      // "Could not hold it" only counts with a word about the car's direction, so that
      // "the battery could not hold a charge" is not read as a steering failure.
      ...['could not hold', 'cannot hold', 'could not control', 'cannot control'].flatMap((h) =>
        ['side', 'lane', 'road', 'steer', 'steering', 'wheel', 'straight'].map((w) => [h, w]),
      ),
    ],
    area: 'steering',
    possibilities: [p('Power steering failure'), p('A worn or damaged steering part')],
  },
  {
    id: 'smoke-fire',
    level: 'stop',
    title: 'Smoke, fire or a burning smell',
    advice:
      'Pull over, switch off, get everyone out and stand well away. If you see flames, call emergency services.',
    patterns: [['smoke'], ['flame'], ['fire'], ['burn']],
    // Exhaust smoke has its own rule; tobacco smoke is not a vehicle fault.
    unless: ['exhaust', 'tailpipe', 'cigarette', 'cigar', 'vape', 'tobacco'],
    possibilities: [
      p('An electrical fault'),
      p('Oil or fluid leaking onto hot parts'),
      p('Overheating'),
    ],
  },
  {
    id: 'fumes',
    level: 'stop',
    title: 'Exhaust fumes in the cabin',
    advice:
      'Stop, switch off and get into fresh air. Exhaust gas can contain carbon monoxide, which is poisonous. Seek medical help if anyone feels unwell.',
    patterns: [
      ['fume'],
      ['dizzy'],
      ['carbon monoxide'],
      ['exhaust', 'inside'],
      ['exhaust', 'cabin'],
    ],
    possibilities: [p('An exhaust leak'), p('A damaged seal letting fumes in')],
  },
  {
    id: 'fuel-leak',
    level: 'stop',
    title: 'Fuel smell or leak',
    advice:
      'Stop and switch off. Do not smoke or use anything that could spark. Leaking fuel is a fire risk.',
    patterns: [
      ['fuel', 'smell'],
      ['smell', 'fuel'],
      ['fuel', 'leak'],
      ['fuel', 'drip'],
      ['puddle', 'fuel'],
      ['fuel', 'puddle'],
      ['pool', 'fuel'],
    ],
    area: 'fuel',
    possibilities: [p('A leaking fuel line or seal'), p('A damaged tank or filler')],
  },
  {
    id: 'overheating',
    level: 'stop',
    title: 'Engine overheating',
    advice: 'Stop safely and switch off. Do not open the coolant cap while hot: it can scald.',
    patterns: [
      ['overheat'],
      ['temperature', 'red'],
      ['temperature', 'high'],
      ['temperature', 'rise'],
      ['gauge', 'red'],
      ['steam'],
      ['coolant', 'boil'],
      ['temperature', 'warning'],
      ['temperature', 'light'],
      ['temperature', 'flash'],
      ['boil'],
      ['gauge', 'h'],
      ['hit', 'h'],
    ],
    possibilities: [
      p('Low coolant or a leak', 'common'),
      p('A failed fan, thermostat or water pump'),
    ],
  },
  {
    id: 'oil-pressure',
    level: 'stop',
    title: 'Oil warning light',
    advice:
      'Stop and switch the engine off straight away. Low oil pressure can destroy an engine within minutes.',
    patterns: [
      ['oil', 'light'],
      ['oil', 'pressure'],
      ['oil', 'warning'],
    ],
    possibilities: [p('Very low oil level'), p('A failed oil pump or sensor')],
  },
  {
    id: 'power-loss',
    level: 'stop',
    title: 'Loss of power',
    advice:
      'Move off the road or to the slowest lane as soon as it is safe, switch on hazard lights and stop. Do not continue on fast roads.',
    patterns: [
      ['lost', 'power'],
      ['power', 'lost'],
      ['not accelerate'],
      ['reduced', 'power'],
      ['limp', 'mode'],
      ...WHILE_MOVING.flatMap((road) => [
        ['stall', road],
        ['die', road],
        ['cut out', road],
      ]),
      ['engine', 'cut out'],
      ['engine', 'cut off', 'while'],
    ],
    possibilities: [
      p('A fuel delivery problem'),
      p('A sensor fault putting the engine into a protection mode'),
      p('A turbo or gearbox fault'),
    ],
  },
  {
    id: 'high-voltage',
    level: 'stop',
    title: 'High-voltage or hybrid system warning',
    advice:
      'Stop safely and get professional help. Never touch orange cables or open high-voltage parts.',
    patterns: [
      ['high voltage'],
      ['hybrid', 'warning'],
      ['hybrid', 'system'],
      ['ev', 'warning'],
      ['orange', 'cable'],
    ],
    area: 'high-voltage',
    possibilities: [p('A fault in the high-voltage battery, motor or their controls')],
  },
  {
    id: 'tyre-failure',
    level: 'stop',
    title: 'Damaged or flat tyre',
    advice:
      'Do not drive on it. Fit the spare if you can do so safely away from traffic, or call for help.',
    patterns: [
      ['bulge'],
      ['tyre', 'flat'],
      ['flat', 'tyre'],
      ['blowout'],
      ['blow out'],
      ['puncture'],
      ['tyre', 'cord'],
      ['tread', 'peel'],
      ['tyre', 'peel'],
    ],
    area: 'tyres',
    possibilities: [p('Impact damage'), p('A puncture')],
  },
  {
    id: 'wheel-loose',
    level: 'stop',
    title: 'Wheel may be loose',
    advice: 'Stop straight away. A loose wheel can come off.',
    patterns: [
      ['wheel', 'loose'],
      ['wobble'],
      ['wheel', 'nut'],
      ['wheel', 'come off'],
      ['wheel', 'fall off'],
    ],
    area: 'suspension',
    possibilities: [p('Loose wheel nuts'), p('A failed wheel bearing or suspension part')],
  },
  {
    id: 'misfire-flashing',
    level: 'stop',
    title: 'Flashing engine light',
    advice:
      'Slow down and stop safely. A flashing engine light usually means a misfire that can overheat the exhaust.',
    patterns: [
      ['engine', 'light', 'flash'],
      ['check engine', 'flash'],
      ['cel', 'flash'],
      ['mil', 'flash'],
    ],
    possibilities: [p('Ignition fault such as a coil or spark plug'), p('A fuel injector fault')],
  },
  {
    id: 'red-warning',
    level: 'stop',
    title: 'Red warning light',
    advice:
      'A red light usually means stop safely as soon as you can. Check the owner’s manual for that symbol.',
    patterns: [
      ['red', 'light'],
      ['red', 'warning'],
    ],
    possibilities: [p('Depends on the symbol: check the owner’s manual or the Learn tab')],
  },
];

const SOON_RULES: Rule[] = [
  {
    id: 'airbag',
    level: 'soon',
    title: 'Airbag warning',
    advice:
      'Airbags may not work in a crash. Have it checked promptly. Never try to repair airbag parts yourself.',
    patterns: [['airbag'], ['srs']],
    area: 'airbags',
    possibilities: [p('A fault in an airbag, seatbelt pre-tensioner or their wiring')],
  },
  {
    id: 'brake-noise',
    level: 'soon',
    title: 'Brake noise, pulling or shudder',
    advice: 'Have the brakes inspected before driving far. Leave extra distance until then.',
    patterns: [
      ['brake', 'grind'],
      ['grind'],
      ['brake', 'pull'],
      ['brake', 'shudder'],
      ['brake', 'vibrate'],
      ['brake', 'squeal'],
      ['brake', 'noise'],
    ],
    area: 'brakes',
    possibilities: [
      p('Worn brake pads', 'common'),
      p('Worn or warped discs'),
      p('A sticking brake caliper'),
    ],
  },
  {
    id: 'abs',
    level: 'soon',
    title: 'ABS warning',
    advice:
      'Normal brakes usually still work, but wheels may lock in an emergency stop. Drive gently and get it checked.',
    patterns: [['abs']],
    area: 'brakes',
    possibilities: [p('A wheel speed sensor fault'), p('An ABS module fault')],
  },
  {
    id: 'vibration',
    level: 'soon',
    title: 'Vibration or shaking',
    advice: 'Reduce speed and get it checked soon. If it gets worse quickly, stop.',
    patterns: [['shake'], ['vibrate'], ['shudder']],
    area: 'tyres',
    possibilities: [
      p('Wheels out of balance', 'common'),
      p('Tyre damage'),
      p('Worn suspension or driveshaft parts'),
    ],
  },
  {
    id: 'tyre-pressure',
    level: 'soon',
    title: 'Tyre pressure warning',
    advice:
      'Slow down, look for damage and check pressures when cold. Do not drive on a flat or damaged tyre.',
    patterns: [['tyre', 'pressure'], ['tpms'], ['tyre', 'low']],
    area: 'tyres',
    possibilities: [p('A slow puncture'), p('Normal pressure loss over time or with cold weather')],
  },
  {
    id: 'check-engine',
    level: 'soon',
    title: 'Check engine light',
    advice:
      'Get the fault codes read soon. If the engine runs badly or the light starts flashing, stop.',
    patterns: [['check engine'], ['engine', 'light'], ['cel'], ['mil']],
    possibilities: [p('A sensor or emissions fault'), p('A loose fuel cap')],
  },
  {
    id: 'suspension-noise',
    level: 'soon',
    title: 'Knock or rattle over bumps',
    advice: 'Have the suspension and underside inspected soon.',
    patterns: [['rattle'], ['clunk'], ['knock'], ['bump']],
    area: 'suspension',
    possibilities: [
      p('Worn suspension bushes or links'),
      p('A loose heat shield or exhaust mount'),
    ],
  },
  {
    id: 'cv-click',
    level: 'soon',
    title: 'Clicking when turning',
    advice: 'Have it checked soon. A worn driveshaft joint can fail.',
    patterns: [
      ['click', 'turn'],
      ['click', 'lock'],
    ],
    area: 'suspension',
    possibilities: [p('A worn driveshaft (CV) joint', 'common')],
  },
  {
    id: 'coolant-low',
    level: 'soon',
    title: 'Low coolant',
    advice:
      'Top up only when the engine is cold, and find out why it dropped. Watch the temperature gauge.',
    patterns: [
      ['coolant', 'low'],
      ['coolant', 'drop'],
      ['coolant', 'losing'],
      ['sweet', 'smell'],
      ['coolant', 'below'],
      ['coolant', 'min'],
    ],
    possibilities: [p('A small leak'), p('Normal loss over a long time')],
  },
  {
    id: 'charging',
    level: 'soon',
    title: 'Battery or charging warning',
    advice:
      'Avoid long trips and get it checked. Watch the temperature gauge: a broken belt can also stop cooling.',
    patterns: [['battery', 'light'], ['charging'], ['alternator']],
    possibilities: [p('Alternator or drive belt fault'), p('A failing battery')],
  },
  {
    id: 'warning-light',
    level: 'soon',
    title: 'Warning light on',
    advice:
      'Look up the symbol in the owner’s manual or the Learn tab. Red usually means stop; amber means get it checked.',
    patterns: [
      ['light', 'dashboard'],
      ['warning', 'light'],
      ['dash', 'light'],
      ['light', 'came on'],
    ],
    unless: ['spanner', 'wrench', 'service'],
    askFollowUps: true,
    possibilities: [p('Depends on the symbol')],
  },
  {
    id: 'pulling',
    level: 'soon',
    title: 'Vehicle pulls to one side',
    advice: 'Have the tyres, alignment and brakes checked soon.',
    patterns: [
      ['pull', 'side'],
      ['pull', 'left'],
      ['pull', 'right'],
    ],
    area: 'tyres',
    possibilities: [
      p('Uneven tyre pressure', 'common'),
      p('Wheel alignment'),
      p('A sticking brake'),
    ],
  },
  {
    id: 'exhaust-smoke',
    level: 'soon',
    title: 'Smoke from the exhaust',
    advice: 'Get it checked soon. If there is smoke from anywhere else, or a burning smell, stop.',
    patterns: [
      ['exhaust', 'smoke'],
      ['smoke', 'exhaust'],
      ['tailpipe', 'smoke'],
    ],
    possibilities: [
      p('Burning oil (blue smoke)'),
      p('Coolant entering the engine (thick white smoke)'),
      p('Running rich (black smoke)'),
    ],
  },
  {
    id: 'leak',
    level: 'soon',
    title: 'Fluid leak',
    advice:
      'Note the colour and where it drips from, and get it checked soon. If it is near a wheel, it may be brake fluid: do not drive.',
    patterns: [['leak'], ['puddle'], ['drip']],
    possibilities: [p('Oil, coolant, gearbox or brake fluid, depending on colour')],
  },
];

const MONITOR_RULES: Rule[] = [
  {
    id: 'wipers',
    level: 'monitor',
    title: 'Wipers',
    advice:
      'Replace the blades or top up the washer fluid. Poor visibility is a hazard, so do not leave it long.',
    patterns: [['wiper'], ['streak']],
    possibilities: [p('Worn wiper blades', 'common')],
  },
  {
    id: 'air-conditioning',
    level: 'monitor',
    title: 'Air conditioning',
    advice: 'Mention it at the next service. A/C work needs a qualified technician.',
    patterns: [
      ['ac', 'warm'],
      ['air conditioning'],
      ['ac', 'smell'],
      ['musty'],
      ['ac', 'not cold'],
    ],
    possibilities: [p('Low refrigerant or a leak'), p('A dirty cabin filter or evaporator')],
  },
  {
    id: 'fuel-gauge',
    level: 'monitor',
    title: 'Fuel gauge',
    advice:
      'Keep track of distance since refuelling so you do not run out, and mention it at the next service.',
    patterns: [['fuel', 'gauge']],
    possibilities: [p('A faulty fuel level sender')],
  },
  {
    id: 'comfort',
    level: 'monitor',
    title: 'Comfort or electronics',
    advice: 'Not a safety issue on its own. Mention it at the next service.',
    patterns: [
      ['radio'],
      ['infotainment'],
      ['bluetooth'],
      ['door', 'squeak'],
      ['door', 'hinge'],
      ['squeak', 'hinge'],
    ],
    possibilities: [p('A fuse, connection or worn part')],
  },
  {
    id: 'service-reminder',
    level: 'monitor',
    title: 'Service reminder',
    advice: 'Book the scheduled service.',
    patterns: [['service', 'reminder'], ['spanner'], ['wrench', 'light'], ['service', 'due']],
    possibilities: [p('Scheduled maintenance is due', 'common')],
  },
];

export const RULES: Rule[] = [...STOP_RULES, ...SOON_RULES, ...MONITOR_RULES];

/** Every word the rules know, used to correct typos. */
export const VOCABULARY: ReadonlySet<string> = new Set(
  RULES.flatMap((r) => [...r.patterns.flat(), ...(r.unless ?? [])]).flatMap((t) => t.split(' ')),
);

/**
 * Words about safety-critical parts or hazards. If one appears, not negated and not described as
 * normal, the result is never "monitor", even when a minor rule also matched: a minor match must
 * not hide a safety problem that no rule understood.
 */
export const SAFETY_WORDS: ReadonlySet<string> = new Set([
  'brake',
  'pedal',
  'steering',
  'tyre',
  'smoke',
  'burn',
  'flame',
  'fire',
  'overheat',
  'temperature',
  'stall',
  'airbag',
  'abs',
]);
