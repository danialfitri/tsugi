import type { ExportData } from './export.ts';

type Table = keyof ExportData;

function duplicateIds(table: Table, rows: { id: string }[]): string[] {
  const seen = new Set<string>();
  const errors: string[] = [];
  for (const { id } of rows) {
    if (seen.has(id)) errors.push(`${table}: the id ${id} is used more than once`);
    seen.add(id);
  }
  return errors;
}

function missingRefs(
  table: Table,
  rows: Record<string, unknown>[],
  field: string,
  known: Set<string>,
): string[] {
  return rows
    .filter((row) => typeof row[field] === 'string' && !known.has(row[field]))
    .map((row) => `${table}: ${String(row['id'])} points to a ${field} that is not in the file`);
}

/**
 * Checks what a schema cannot: every id is unique within its table, and every record belongs to
 * a vehicle (and service item) that is in the same file. Returns plain-language errors.
 */
export function checkIntegrity(data: ExportData): string[] {
  const tables = Object.entries(data) as [Table, { id: string }[]][];
  const errors = tables.flatMap(([table, rows]) => duplicateIds(table, rows));
  const vehicles = new Set(data.vehicles.map((v) => v.id));
  const items = new Set(data.serviceItems.map((i) => i.id));
  for (const [table, rows] of tables) {
    if (table !== 'vehicles') errors.push(...missingRefs(table, rows, 'vehicleId', vehicles));
  }
  errors.push(...missingRefs('serviceRecords', data.serviceRecords, 'itemId', items));
  return errors;
}
