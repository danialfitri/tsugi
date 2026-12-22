import { RED_FLAG_IDS, type RedFlagAnswer, type RedFlagId } from '@tsugi/schema';
import { useTranslation } from 'react-i18next';

type Choice = RedFlagId | 'none' | 'unsure';

function isChecked(answer: RedFlagAnswer | undefined, choice: Choice): boolean {
  if (!answer) return false;
  if (answer.kind === 'flags') return answer.flags.includes(choice as RedFlagId);
  return answer.kind === choice;
}

/** Works out the new answer after one box is ticked or unticked. */
export function toggleRedFlag(
  answer: RedFlagAnswer | undefined,
  choice: Choice,
  on: boolean,
): RedFlagAnswer | undefined {
  if (choice === 'none' || choice === 'unsure') return on ? { kind: choice } : undefined;
  const current = answer?.kind === 'flags' ? answer.flags : [];
  const flags = on ? [...current, choice] : current.filter((f) => f !== choice);
  return flags.length > 0 ? { kind: 'flags', flags } : undefined;
}

interface RedFlagCheckProps {
  value: RedFlagAnswer | undefined;
  onChange: (answer: RedFlagAnswer | undefined) => void;
}

/**
 * The danger-sign check, shown before any result. Ticking any sign means "stop now", whatever
 * else was typed. "None of these" and "Not sure" clear the signs, and the other way round.
 */
export function RedFlagCheck({ value, onChange }: RedFlagCheckProps) {
  const { t } = useTranslation();
  const choices: Choice[] = [...RED_FLAG_IDS, 'none', 'unsure'];
  return (
    <fieldset className="card red-flag-check">
      <legend className="red-flag-legend">{t('redFlags.legend')}</legend>
      <p className="field-hint">{t('redFlags.hint')}</p>
      <div className="red-flag-list">
        {choices.map((choice) => {
          const checked = isChecked(value, choice);
          const extra = choice === 'none' || choice === 'unsure' ? ' is-answer' : '';
          return (
            <label key={choice} className={`red-flag${checked ? ' is-selected' : ''}${extra}`}>
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => onChange(toggleRedFlag(value, choice, e.target.checked))}
              />
              {t(`redFlags.items.${choice}`)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Under every result below "stop now": what would make it urgent, and a way back to the check. */
export function EscalationNote({ onWorse }: { onWorse: () => void }) {
  const { t } = useTranslation();
  return (
    <section className="card escalation" aria-labelledby="escalation">
      <h2 id="escalation">{t('redFlags.escalationTitle')}</h2>
      <p>{t('redFlags.escalation')}</p>
      <ul className="plain-list">
        {RED_FLAG_IDS.map((id) => (
          <li key={id}>{t(`redFlags.items.${id}`)}</li>
        ))}
      </ul>
      <button type="button" className="button primary wide" onClick={onWorse}>
        {t('redFlags.worse')}
      </button>
    </section>
  );
}

/** Moves focus (and so the view) to the first box of the safety check, for "it got worse". */
export function focusRedFlagCheck() {
  document.querySelector<HTMLInputElement>('.red-flag-check input')?.focus();
}

/** A saved answer in one line, with a button to change it. */
export function RedFlagSummary({
  value,
  onChange,
}: {
  value: RedFlagAnswer;
  onChange: () => void;
}) {
  const { t } = useTranslation();
  const text =
    value.kind === 'flags'
      ? t('redFlags.summaryFlags', {
          flags: value.flags.map((f) => t(`redFlags.items.${f}`)).join('; '),
        })
      : t(`redFlags.summary.${value.kind}`);
  return (
    <div className="card red-flag-summary">
      <p>
        <strong>{t('redFlags.summaryLabel')}</strong> {text}
      </p>
      <button type="button" className="button" onClick={onChange}>
        {t('redFlags.change')}
      </button>
    </div>
  );
}
