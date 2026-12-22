/** Questions asked when a description is too vague to judge. A "yes" triggers the rule. */

export type Answer = 'yes' | 'no' | 'unsure';

export interface FollowUp {
  id: string;
  question: string;
  ruleId: string;
}

export const FOLLOW_UPS: FollowUp[] = [
  {
    id: 'brake-pedal',
    question: 'Does the brake pedal feel soft or sink, or do the brakes feel weaker?',
    ruleId: 'brake-failure',
  },
  {
    id: 'steering',
    question: 'Is the steering heavy, loose or not responding normally?',
    ruleId: 'steering-loss',
  },
  { id: 'smoke', question: 'Is there smoke, flames or a burning smell?', ruleId: 'smoke-fire' },
  { id: 'fuel-smell', question: 'Can you smell fuel, or see fuel leaking?', ruleId: 'fuel-leak' },
  {
    id: 'temperature',
    question: 'Is the temperature gauge high, or a temperature light on, or is there steam?',
    ruleId: 'overheating',
  },
  { id: 'red-light', question: 'Is a red warning light on?', ruleId: 'red-warning' },
  {
    id: 'power-loss',
    question: 'Has the vehicle lost power or become hard to control?',
    ruleId: 'power-loss',
  },
];
