import type { z } from 'zod';
import { CURRENT_SCHEMA_VERSION, ExportEnvelope, ExportEnvelopeV1, migrateV1 } from './export.ts';
import { checkIntegrity } from './integrity.ts';

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; errors: string[] };

/** Rewords the commonest validation messages in plain English. Others are kept as they are. */
function plainMessage(issue: z.core.$ZodIssue): string {
  if (issue.code === 'too_big' && issue.origin === 'string') {
    return `Keep this to ${String(issue.maximum)} characters or fewer`;
  }
  if (issue.code === 'too_small' && issue.origin === 'string' && issue.minimum === 1) {
    return 'This is required';
  }
  if ((issue.code === 'too_small' || issue.code === 'too_big') && issue.origin === 'number') {
    return numberLimit(
      issue.code === 'too_small',
      issue.inclusive !== false,
      issue.code === 'too_small' ? issue.minimum : issue.maximum,
    );
  }
  return issue.message;
}

function numberLimit(atLeast: boolean, inclusive: boolean, limit: unknown): string {
  const n = String(limit);
  if (atLeast) return inclusive ? `Must be ${n} or more` : `Must be more than ${n}`;
  return inclusive ? `Must be ${n} or less` : `Must be less than ${n}`;
}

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
    const message = plainMessage(issue);
    return path ? `${path}: ${message}` : message;
  });
  return { ok: false, errors };
}

function versionOf(raw: unknown): unknown {
  return typeof raw === 'object' && raw !== null && 'schemaVersion' in raw
    ? raw.schemaVersion
    : undefined;
}

const NEWER_VERSION =
  'schemaVersion: This file was made by a newer version of Tsugi. Update the app first.';

/**
 * Reads an export file's text and validates it. Older versions are upgraded to the current
 * one. Never throws.
 */
export function parseExport(json: string): ValidationResult<ExportEnvelope> {
  let raw: unknown;
  try {
    // Some editors save a byte-order mark at the start, which JSON.parse does not accept.
    raw = JSON.parse(json.replace(/^\uFEFF/, ''));
  } catch {
    return { ok: false, errors: ['The file is not valid JSON'] };
  }
  const result = parseEnvelope(raw);
  if (!result.ok) return result;
  const errors = checkIntegrity(result.value.data);
  return errors.length > 0 ? { ok: false, errors } : result;
}

function parseEnvelope(raw: unknown): ValidationResult<ExportEnvelope> {
  const version = versionOf(raw);
  if (version === 1) {
    const v1 = validate(ExportEnvelopeV1, raw);
    return v1.ok ? { ok: true, value: migrateV1(v1.value) } : v1;
  }
  if (typeof version === 'number' && version > CURRENT_SCHEMA_VERSION) {
    return { ok: false, errors: [NEWER_VERSION] };
  }
  return validate(ExportEnvelope, raw);
}
