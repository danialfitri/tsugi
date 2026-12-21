import { useSyncExternalStore } from 'react';

export type Route = { name: 'garage' } | { name: 'vehicle'; id: string } | { name: 'settings' };

/** Reads a hash such as `#/vehicle/abc` into a route. Unknown hashes go to the garage. */
export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/');
  if (parts[0] === 'settings') return { name: 'settings' };
  if (parts[0] === 'vehicle' && parts[1])
    return { name: 'vehicle', id: decodeURIComponent(parts[1]) };
  return { name: 'garage' };
}

export function href(route: Route): string {
  if (route.name === 'vehicle') return `#/vehicle/${encodeURIComponent(route.id)}`;
  if (route.name === 'settings') return '#/settings';
  return '#/';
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
