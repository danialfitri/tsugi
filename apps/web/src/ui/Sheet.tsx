import { type ReactNode, useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon.tsx';
import { focusHeading } from './focus.ts';

interface SheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/** Keeps Tab and Shift+Tab inside the sheet while it is open. */
function trapTab(event: KeyboardEvent, sheet: HTMLElement | null) {
  if (!sheet) return;
  const items = [...sheet.querySelectorAll<HTMLElement>(FOCUSABLE)];
  const [first, last] = [items[0], items.at(-1)];
  if (!first || !last) return;
  const edge = event.shiftKey ? first : last;
  if (document.activeElement !== edge && sheet.contains(document.activeElement)) return;
  event.preventDefault();
  (event.shiftKey ? last : first).focus();
}

/** Where focus goes when the sheet closes: back where it was, or the page heading if that is gone. */
function restoreFocus(previous: HTMLElement | null) {
  if (previous?.isConnected) return previous.focus();
  focusHeading();
}

/** Moves focus into the sheet when it opens, back when it closes, and closes on Escape. */
function useFocusOnOpen(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('input, select, textarea')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
      if (event.key === 'Tab') trapTab(event, ref.current);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      // After a save that changes screen, the old element may be gone; wait for the new screen.
      setTimeout(() => restoreFocus(previous));
    };
  }, []);
  return ref;
}

/** A modal panel that slides up on phones and floats in the middle on larger screens. */
export function Sheet({ title, onClose, children }: SheetProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const ref = useFocusOnOpen(onClose);
  return (
    <div className="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref}>
        <header className="sheet-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-button" onClick={onClose}>
            <Icon name="close" label={t('common.close')} />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
