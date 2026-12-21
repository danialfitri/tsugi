import type { z } from 'zod';
import { ExportEnvelope } from './export.ts';

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; errors: string[] };

/** Checks unknown input against a schema and returns readable error messages. */
export function validate<S extends z.ZodType>(
  schema: S,
  input: unknown,
): ValidationResult<z.output<S>> {
  const result = schema.safeParse(input);
  if (result.success) {
    return { ok: true, value: result.data };
  }
  const errors = result.error.issues.map((issue) => {
    const path = issue.path.join('.');
    return path ? `${path}: ${issue.message}` : issue.message;
  });
  return { ok: false, errors };
}

/** Reads an export file's text and validates it. Never throws. */
export function parseExport(json: string): ValidationResult<ExportEnvelope> {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, errors: ['The file is not valid JSON'] };
  }
  return validate(ExportEnvelope, raw);
}
