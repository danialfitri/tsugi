/** Focuses the page's main heading so screen readers announce the new screen. */
export function focusHeading(): boolean {
  const heading = document.querySelector<HTMLElement>('main h1');
  if (!heading) return false;
  heading.tabIndex = -1;
  heading.focus();
  return true;
}

/** Names the browser tab after the screen, for example "Weekly check · Tsugi". */
export function titleFromHeading(): void {
  const heading = document.querySelector('main h1')?.textContent?.trim();
  document.title = heading && heading !== 'Tsugi' ? `${heading} · Tsugi` : 'Tsugi';
}

/** True when nothing on the current screen has focus yet, so moving it would not interrupt. */
export function focusIsIdle(): boolean {
  const active = document.activeElement;
  return !active || active === document.body || !document.querySelector('main')?.contains(active);
}
