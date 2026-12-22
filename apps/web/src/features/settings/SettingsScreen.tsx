import { type DistanceUnit, PressureUnit } from '@tsugi/schema';
import { useTranslation } from 'react-i18next';
import { useSettings } from '../../db/hooks.ts';
import { saveSettings } from '../../db/repo.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Segmented, SelectField } from '../../ui/fields.tsx';
import { DataSection } from './DataSection.tsx';
import { track } from '../../ui/WriteError.tsx';

const CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'JPY',
  'MYR',
  'SGD',
  'AUD',
  'NZD',
  'CAD',
  'INR',
  'IDR',
  'THB',
  'PHP',
  'HKD',
  'CNY',
  'KRW',
];

const PRESSURE_UNITS = PressureUnit.options;

function PreferencesSection() {
  const { t } = useTranslation();
  const settings = useSettings();
  return (
    <section className="card" aria-labelledby="prefs-heading">
      <h2 id="prefs-heading">{t('settings.preferences')}</h2>
      <Segmented<DistanceUnit>
        label={t('settings.units')}
        value={settings.distanceUnit}
        onChange={(distanceUnit) => void track(saveSettings({ distanceUnit }))}
        options={[
          { value: 'km', label: t('units.km') },
          { value: 'mi', label: t('units.mi') },
        ]}
      />
      <p className="field-hint">{t('settings.unitsHint')}</p>
      <SelectField
        label={t('settings.currency')}
        value={settings.currency}
        onChange={(currency) => void track(saveSettings({ currency }))}
        options={CURRENCIES.map((code) => ({ value: code, label: code }))}
      />
      <Segmented<PressureUnit>
        label={t('settings.pressure')}
        value={settings.pressureUnit}
        onChange={(pressureUnit) => void track(saveSettings({ pressureUnit }))}
        options={PRESSURE_UNITS.map((u) => ({ value: u, label: u }))}
      />
    </section>
  );
}

function SafetySection() {
  const { t } = useTranslation();
  return (
    <section className="card safety" aria-labelledby="safety-heading">
      <h2 id="safety-heading">
        <Icon name="shield" /> {t('settings.safetyTitle')}
      </h2>
      <p>{t('settings.safety1')}</p>
      <p>{t('settings.safety2')}</p>
      <p>{t('settings.safety3')}</p>
    </section>
  );
}

function AboutSection() {
  const { t } = useTranslation();
  return (
    <section className="card" aria-labelledby="about-heading">
      <h2 id="about-heading">{t('settings.aboutTitle')}</h2>
      <p>{t('settings.about1')}</p>
      <p className="field-hint">{t('settings.about2')}</p>
    </section>
  );
}

export function SettingsScreen() {
  const { t } = useTranslation();
  return (
    <main className="screen">
      <header className="screen-header">
        <p className="eyebrow">{t('app.name')}</p>
        <h1>{t('settings.title')}</h1>
      </header>
      <PreferencesSection />
      <DataSection />
      <SafetySection />
      <AboutSection />
    </main>
  );
}
