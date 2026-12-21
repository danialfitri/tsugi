import { useTranslation } from 'react-i18next';
import { GarageScreen } from './features/garage/GarageScreen.tsx';
import { SettingsScreen } from './features/settings/SettingsScreen.tsx';
import { VehicleScreen } from './features/vehicle/VehicleScreen.tsx';
import { type Route, href, useRoute } from './lib/route.ts';
import { Icon, type IconName } from './ui/Icon.tsx';

function TabLink({
  to,
  icon,
  label,
  active,
}: {
  to: Route;
  icon: IconName;
  label: string;
  active: boolean;
}) {
  return (
    <a
      href={href(to)}
      className={active ? 'tab is-active' : 'tab'}
      aria-current={active ? 'page' : undefined}
    >
      <Icon name={icon} />
      <span>{label}</span>
    </a>
  );
}

function TabBar({ route }: { route: Route }) {
  const { t } = useTranslation();
  return (
    <nav className="tab-bar" aria-label={t('app.navigation')}>
      <TabLink
        to={{ name: 'garage' }}
        icon="garage"
        label={t('garage.title')}
        active={route.name !== 'settings'}
      />
      <TabLink
        to={{ name: 'settings' }}
        icon="gear"
        label={t('settings.title')}
        active={route.name === 'settings'}
      />
    </nav>
  );
}

function Screen({ route }: { route: Route }) {
  if (route.name === 'vehicle') return <VehicleScreen id={route.id} />;
  if (route.name === 'settings') return <SettingsScreen />;
  return <GarageScreen />;
}

export function App() {
  const route = useRoute();
  return (
    <div className="app">
      <Screen route={route} />
      <TabBar route={route} />
    </div>
  );
}
