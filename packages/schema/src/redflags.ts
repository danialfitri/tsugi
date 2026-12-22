import { z } from 'zod';

/**
 * Danger signs the owner taps before any triage result is shown. Any of them means "stop now",
 * whatever was typed.
 */
export const RED_FLAG_IDS = [
  'brakes',
  'steering',
  'smoke-fire',
  'fuel',
  'overheating',
  'red-light',
  'power-loss',
  'wheel-tyre',
] as const;

export const RedFlagId = z.enum(RED_FLAG_IDS);

/** The owner's answer to the red-flag check. */
export const RedFlagAnswer = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('flags'), flags: z.array(RedFlagId).min(1) }),
  z.object({ kind: z.literal('none') }),
  z.object({ kind: z.literal('unsure') }),
]);

export type RedFlagId = z.infer<typeof RedFlagId>;
export type RedFlagAnswer = z.infer<typeof RedFlagAnswer>;
