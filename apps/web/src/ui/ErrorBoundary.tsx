import { Component, type ReactNode } from 'react';
import i18n from '../i18n.ts';

interface State {
  failed: boolean;
}

/**
 * Catches a screen that fails to render or load (for example a screen that cannot be fetched
 * after an update while offline), so the app shows a way out instead of a blank page.
 * Data on the device is untouched.
 */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey: string }, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidUpdate(previous: { resetKey: string }) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey)
      this.setState({ failed: false });
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="screen">
        <h1>{i18n.t('app.errorTitle')}</h1>
        <p>{i18n.t('app.errorBody')}</p>
        <button type="button" className="button primary" onClick={() => window.location.reload()}>
          {i18n.t('app.reload')}
        </button>
      </main>
    );
  }
}
