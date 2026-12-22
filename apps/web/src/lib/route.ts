import { useSyncExternalStore } from 'react';

export type VehicleSection = 'register' | 'backfill' | 'check' | 'issues';

export type Route =
  | { name: 'garage' }
  | { name: 'vehicle'; id: string }
  | { name: VehicleSection; vehicleId: string }
  | { name: 'issue' | 'brief'; vehicleId: string; issueId: string }
  | { name: 'learn' }
  | { name: 'triage' }
  | { name: 'explainer'; id: string }
  | { name: 'dtc'; code?: string }
  | { name: 'settings' };

const SECTIONS: readonly string[] = ['register', 'backfill', 'check', 'issues'];
const SIMPLE: readonly string[] = ['settings', 'learn', 'triage'];

function vehicleRoute([id, section, issueId, extra]: string[]): Route | null {
  if (!id) return null;
  if (section === undefined) return { name: 'vehicle', id };
  if (SECTIONS.includes(section) && issueId === undefined)
    return { name: section as VehicleSection, vehicleId: id };
  if (section === 'issue' && issueId) {
    return { name: extra === 'brief' ? 'brief' : 'issue', vehicleId: id, issueId };
  }
  return null;
}

function learnRoute([kind, id]: string[]): Route | null {
  if (kind === 'dtc') return id ? { name: 'dtc', code: id } : { name: 'dtc' };
  if (kind === 'explainer' && id) return { name: 'explainer', id };
  return null;
}

/** Decodes a path part; a malformed escape such as "%E0" is kept as typed instead of throwing. */
function safeDecode(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

/** Reads a hash such as `#/vehicle/abc` into a route. Unknown hashes go to the garage. */
export function parseRoute(hash: string): Route {
  const [head = '', ...rest] = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(safeDecode);
  if (SIMPLE.includes(head) && rest.length === 0) return { name: head } as Route;
  const route =
    (head === 'vehicle' && vehicleRoute(rest)) || (head === 'learn' && learnRoute(rest));
  return route || { name: 'garage' };
}

const enc = encodeURIComponent;

function vehicleHref(route: Extract<Route, { vehicleId: string }>): string {
  const base = `#/vehicle/${enc(route.vehicleId)}`;
  if (route.name === 'issue') return `${base}/issue/${enc(route.issueId)}`;
  if (route.name === 'brief') return `${base}/issue/${enc(route.issueId)}/brief`;
  return `${base}/${route.name}`;
}

/** The hash for a route. The inverse of `parseRoute`. */
export function href(route: Route): string {
  switch (route.name) {
    case 'garage':
      return '#/';
    case 'vehicle':
      return `#/vehicle/${enc(route.id)}`;
    case 'explainer':
      return `#/learn/explainer/${enc(route.id)}`;
    case 'dtc':
      return route.code ? `#/learn/dtc/${enc(route.code)}` : '#/learn/dtc';
    case 'settings':
    case 'learn':
    case 'triage':
      return `#/${route.name}`;
    default:
      return vehicleHref(route);
  }
}

export function navigate(route: Route): void {
  window.location.hash = href(route);
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

/** The current route, kept in the URL hash so the back button and refresh work. */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  return parseRoute(hash);
}
