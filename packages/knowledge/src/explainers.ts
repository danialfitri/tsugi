import { RegisterCategory } from '@tsugi/schema';
import { z } from 'zod';
import data from '../data/explainers.json' with { type: 'json' };

const Text = (max: number) => z.string().trim().min(1).max(max);

export const ExplainerKind = z.enum(['fluid', 'part', 'warning-light']);
/** How serious the subject is when something goes wrong. */
export const ExplainerSafety = z.enum(['urgent', 'caution', 'routine']);

export const Explainer = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'Use lower-case letters, digits and dashes'),
    kind: ExplainerKind,
    title: Text(80),
    /** What it does. */
    summary: Text(400),
    /** Why it matters. */
    why: Text(400),
    howOften: Text(300),
    /** Signs of trouble. */
    signs: z.array(Text(160)).min(1).max(8),
    ifIgnored: Text(300),
    safety: ExplainerSafety,
    /** Work on it should be left to a professional. */
    professional: z.boolean(),
    /** For warning lights: the usual colour and what to do now. */
    colour: z.enum(['red', 'amber', 'green', 'blue']).optional(),
    action: Text(300).optional(),
    /** A safety warning shown prominently. */
    warning: Text(300).optional(),
    registerCategory: RegisterCategory.optional(),
  })
  .strict()
  .refine((e) => e.kind !== 'warning-light' || (e.colour !== undefined && e.action !== undefined), {
    message: 'Warning lights need a colour and an action',
  })
  .refine((e) => e.colour !== 'red' || e.safety !== 'routine', {
    message: 'A red warning light cannot be routine',
  });

export const ExplainerFile = z
  .object({
    schemaVersion: z.literal(1),
    license: z.literal('CC-BY-4.0'),
    attribution: z.string().min(1),
    manualReminder: Text(300).refine((t) => /owner's manual/.test(t), {
      message: "The reminder must point to the owner's manual",
    }),
    entries: z.array(Explainer).min(40),
  })
  .strict()
  .refine((f) => new Set(f.entries.map((e) => e.id)).size === f.entries.length, {
    message: 'Explainer ids must be unique',
    path: ['entries'],
  });

export type ExplainerKind = z.infer<typeof ExplainerKind>;
export type ExplainerSafety = z.infer<typeof ExplainerSafety>;
export type Explainer = z.infer<typeof Explainer>;
export type ExplainerFile = z.infer<typeof ExplainerFile>;

/** The bundled explainers, validated when first imported. */
export const explainers: ExplainerFile = ExplainerFile.parse(data);
export const rawExplainers: unknown = data;

export function findExplainer(id: string): Explainer | undefined {
  return explainers.entries.find((e) => e.id === id);
}

/** Case-insensitive search across titles, summaries and signs. */
export function searchExplainers(query: string): Explainer[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return explainers.entries;
  return explainers.entries.filter((e) => {
    const text = [e.title, e.summary, ...e.signs].join(' ').toLowerCase();
    return words.every((w) => text.includes(w));
  });
}
