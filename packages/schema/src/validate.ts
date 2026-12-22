import type { z } from 'zod';
import { CURRENT_SCHEMA_VERSION, ExportEnvelope, ExportEnvelopeV1, migrateV1 } from './export.ts';
import { checkIntegrity } from './integrity.ts';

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
    raw = JSON.parse(json);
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
