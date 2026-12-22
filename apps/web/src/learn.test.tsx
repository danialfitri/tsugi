import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App.tsx';

function open(hash: string) {
  window.location.hash = hash;
  return render(<App />);
}

describe('Learn', () => {
  it('is a tab that lists warning lights, fluids and parts', async () => {
    open('#/learn');
    expect(await screen.findByRole('heading', { name: 'Learn', level: 1 })).toBeInTheDocument();
    const tab = screen.getByRole('link', { name: 'Learn' });
    expect(tab).toHaveAttribute('aria-current', 'page');
    for (const name of ['Warning lights', 'Fluids', 'Parts']) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    }
    expect(screen.getByText(/owner's manual is the authority/)).toBeInTheDocument();
  });

  it('filters explainers by search text', async () => {
    const user = userEvent.setup();
    open('#/learn');
    await user.type(await screen.findByLabelText(/search lights/i), 'spongy');
    expect(screen.getByRole('link', { name: /brake fluid/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Parts' })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText(/search lights/i), 'zzzz');
    expect(screen.getByText('Nothing matches that search.')).toBeInTheDocument();
  });

  it('puts urgent advice first on a red warning light', async () => {
    open('#/learn/explainer/light-oil-pressure');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/Stop safely and switch the engine off/);
    expect(screen.getByText(/best left to a qualified professional/)).toBeInTheDocument();
    expect(screen.queryByText('How often')).not.toBeInTheDocument();
  });

  it('shows how often for fluids and handles unknown ids', async () => {
    const { unmount } = open('#/learn/explainer/coolant');
    expect(await screen.findByText('How often')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/Never open the radiator/);
    unmount();
    open('#/learn/explainer/nope');
    expect(await screen.findByText('That explainer does not exist.')).toBeInTheDocument();
  });
});

describe('Fault code lookup', () => {
  it('explains a known generic code from the link', async () => {
    open('#/learn/dtc/P0301');
    const result = await screen.findByRole('region', { name: /P0301/ });
    expect(result).toHaveTextContent('Misfire detected in cylinder 1');
    expect(result).toHaveTextContent('Ignition system or misfire');
    expect(result).toHaveTextContent(/qualified mechanic/);
  });

  it('warns to stop for serious codes and never guesses maker codes', async () => {
    const user = userEvent.setup();
    open('#/learn/dtc');
    const input = await screen.findByLabelText('Code or word');
    await user.type(input, 'p0524');
    expect(screen.getByRole('alert')).toHaveTextContent(/Stop safely/);
    await user.clear(input);
    await user.type(input, 'P1234');
    expect(screen.getByRole('region', { name: 'P1234' })).toHaveTextContent(
      /manufacturer-specific/,
    );
  });

  it('searches by word and links to matches', async () => {
    const user = userEvent.setup();
    open('#/learn/dtc');
    await user.type(await screen.findByLabelText('Code or word'), 'catalytic');
    const list = screen.getByRole('list');
    expect(within(list).getByRole('link', { name: /P0420/ })).toHaveAttribute(
      'href',
      '#/learn/dtc/P0420',
    );
    await user.type(screen.getByLabelText('Code or word'), 'qqq');
    expect(screen.getByText(/No codes match/)).toBeInTheDocument();
  });
});
