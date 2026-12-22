import { Suspense, lazy, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorBoundary } from './ui/ErrorBoundary.tsx';
import { focusHeading, focusIsIdle, titleFromHeading } from './ui/focus.ts';
import { GarageScreen } from './features/garage/GarageScreen.tsx';
import { VehicleScreen } from './features/vehicle/VehicleScreen.tsx';
import { type Route, href, useRoute } from './lib/route.ts';
import { Icon, type IconName } from './ui/Icon.tsx';
import { WriteErrorNotice } from './ui/WriteError.tsx';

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

const LearnScreen = lazy(async () => ({
  default: (await import('./features/learn/LearnScreen.tsx')).LearnScreen,
}));
const ExplainerScreen = lazy(async () => ({
  default: (await import('./features/learn/ExplainerScreen.tsx')).ExplainerScreen,
}));
const DtcScreen = lazy(async () => ({
  default: (await import('./features/learn/DtcScreen.tsx')).DtcScreen,
}));

const TriageScreen = lazy(async () => ({
  default: (await import('./features/triage/TriageScreen.tsx')).TriageScreen,
}));
const BriefScreen = lazy(async () => ({
  default: (await import('./features/triage/BriefScreen.tsx')).BriefScreen,
}));

const LEARN_ROUTES: Route['name'][] = ['learn', 'triage', 'explainer', 'dtc'];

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
        active={route.name !== 'settings' && !LEARN_ROUTES.includes(route.name)}
      />
      <TabLink
        to={{ name: 'learn' }}
        icon="book"
        label={t('learn.title')}
        active={LEARN_ROUTES.includes(route.name)}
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

function VehicleSection({ route }: { route: Extract<Route, { vehicleId: string }> }) {
  switch (route.name) {
    case 'register':
      return <RegisterScreen vehicleId={route.vehicleId} />;
    case 'backfill':
      return <BackfillScreen vehicleId={route.vehicleId} />;
    case 'check':
      return <WeeklyCheckScreen vehicleId={route.vehicleId} />;
    case 'issues':
      return <IssuesScreen vehicleId={route.vehicleId} />;
    default:
      return <IssueRoute route={route} />;
  }
}

function IssueRoute({ route }: { route: Extract<Route, { issueId: string }> }) {
  if (route.name === 'brief')
    return <BriefScreen vehicleId={route.vehicleId} issueId={route.issueId} />;
  return <IssueScreen vehicleId={route.vehicleId} issueId={route.issueId} />;
}

function LearnSection({ route }: { route: Route }) {
  if (route.name === 'explainer') return <ExplainerScreen id={route.id} />;
  if (route.name === 'triage') return <TriageScreen />;
  if (route.name === 'dtc') return <DtcScreen key={route.code ?? ''} code={route.code} />;
  return <LearnScreen />;
}

function Screen({ route }: { route: Route }) {
  if ('vehicleId' in route) return <VehicleSection route={route} />;
  if (LEARN_ROUTES.includes(route.name)) return <LearnSection route={route} />;
  if (route.name === 'vehicle') return <VehicleScreen id={route.id} />;
  if (route.name === 'settings') return <SettingsScreen />;
  return <GarageScreen />;
}

/** Shown while a screen's code loads. Not a second main landmark, and announced politely. */
function Loading() {
  const { t } = useTranslation();
  return (
    <div className="screen" role="status" aria-busy="true">
      <span className="visually-hidden">{t('app.loading')}</span>
    </div>
  );
}

/**
 * After a screen change, names the tab after the new screen and moves focus to its heading, so
 * screen-reader users hear where they are. Screens load lazily, so this waits briefly for one.
 */
function useScreenChange(routeKey: string) {
  const first = useRef(true);
  useEffect(() => {
    const moveFocus = !first.current;
    first.current = false;
    let tries = 0;
    const timer = setInterval(() => {
      const ready =
        document.querySelector('main h1') && !document.querySelector('[aria-busy="true"]');
      if (ready || ++tries > 40) {
        clearInterval(timer);
        titleFromHeading();
        if (moveFocus && focusIsIdle()) focusHeading();
      }
    }, 50);
    return () => clearInterval(timer);
  }, [routeKey]);
}

export function App() {
  const route = useRoute();
  useScreenChange(JSON.stringify(route));
  return (
    <div className="app">
      <ErrorBoundary resetKey={JSON.stringify(route)}>
        <Suspense fallback={<Loading />}>
          <Screen route={route} />
        </Suspense>
      </ErrorBoundary>
      <WriteErrorNotice />
      <TabBar route={route} />
    </div>
  );
}
