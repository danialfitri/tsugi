import { Suspense, lazy } from 'react';
import { useTranslation } from 'react-i18next';
import { GarageScreen } from './features/garage/GarageScreen.tsx';
import { VehicleScreen } from './features/vehicle/VehicleScreen.tsx';
import { type Route, href, useRoute } from './lib/route.ts';
import { Icon, type IconName } from './ui/Icon.tsx';

// Screens beyond the garage load on demand, so the first screen appears quickly.
const SettingsScreen = lazy(async () => ({
  default: (await import('./features/settings/SettingsScreen.tsx')).SettingsScreen,
}));
const RegisterScreen = lazy(async () => ({
  default: (await import('./features/register/RegisterScreen.tsx')).RegisterScreen,
}));
const BackfillScreen = lazy(async () => ({
  default: (await import('./features/backfill/BackfillScreen.tsx')).BackfillScreen,
}));
const WeeklyCheckScreen = lazy(async () => ({
  default: (await import('./features/check/WeeklyCheckScreen.tsx')).WeeklyCheckScreen,
}));
const IssuesScreen = lazy(async () => ({
  default: (await import('./features/issues/IssuesScreen.tsx')).IssuesScreen,
}));
const IssueScreen = lazy(async () => ({
  default: (await import('./features/issues/IssueScreen.tsx')).IssueScreen,
}));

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
  switch (route.name) {
    case 'vehicle':
      return <VehicleScreen id={route.id} />;
    case 'settings':
      return <SettingsScreen />;
    case 'register':
      return <RegisterScreen vehicleId={route.vehicleId} />;
    case 'backfill':
      return <BackfillScreen vehicleId={route.vehicleId} />;
    case 'check':
      return <WeeklyCheckScreen vehicleId={route.vehicleId} />;
    case 'issues':
      return <IssuesScreen vehicleId={route.vehicleId} />;
    case 'issue':
      return <IssueScreen vehicleId={route.vehicleId} issueId={route.issueId} />;
    default:
      return <GarageScreen />;
  }
}

export function App() {
  const route = useRoute();
  return (
    <div className="app">
      <Suspense fallback={<main className="screen" aria-busy="true" />}>
        <Screen route={route} />
      </Suspense>
      <TabBar route={route} />
    </div>
  );
}
