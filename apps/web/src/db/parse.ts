import { validate } from '@tsugi/schema';
import type { z } from 'zod';

/** Thrown when a form's values do not pass the schema. Holds readable messages. */
export class InputError extends Error {
  readonly errors: string[];
  constructor(errors: string[]) {
    super(errors.join('\n'));
    this.name = 'InputError';
    this.errors = errors;
  }
}

export function parseOrThrow<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = validate(schema, input);
  if (!result.ok) throw new InputError(result.errors);
  return result.value;
}
