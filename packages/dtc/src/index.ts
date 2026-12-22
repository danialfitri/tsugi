import { type DtcAnatomy, decodeAnatomy } from './anatomy.ts';
import { DTC_ENTRIES, type DtcEntry } from './codes.ts';

export * from './anatomy.ts';
export * from './codes.ts';

const BY_CODE = new Map(DTC_ENTRIES.map((e) => [e.code, e]));

export interface DtcLookup {
  anatomy: DtcAnatomy;
  entry?: DtcEntry;
  /** Plain-language guidance about what Tsugi does and does not know about this code. */
  note: string;
}

const NOTES = {
  manufacturer:
    'This is a manufacturer-specific code, so its meaning depends on the maker. Tsugi does not guess: ask a workshop with the right diagnostic tools, or check the maker’s service information.',
  reserved: 'This code is in a reserved range. Check that it was read correctly.',
  unknown:
    'Tsugi does not have a description for this code. The structure above still tells you which system it belongs to.',
  known:
    'A code points to where a fault was detected, not always to the part that failed. Have a qualified mechanic confirm before replacing parts.',
};

/** Looks a code up. Returns null when the text is not a valid five-character code. */
export function lookupCode(input: string): DtcLookup | null {
  const anatomy = decodeAnatomy(input);
  if (!anatomy) return null;
  if (anatomy.scope !== 'generic') return { anatomy, note: NOTES[anatomy.scope] };
  const entry = BY_CODE.get(anatomy.code);
  return entry ? { anatomy, entry, note: NOTES.known } : { anatomy, note: NOTES.unknown };
}

/** Finds codes whose number or description contains the query. */
export function searchCodes(query: string, limit = 50): DtcEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return DTC_ENTRIES.filter(
    (e) => e.code.toLowerCase().startsWith(q) || e.title.toLowerCase().includes(q),
  ).slice(0, limit);
}
