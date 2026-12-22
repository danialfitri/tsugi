import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App.tsx';
import { saveIssue } from './db/records.ts';
import { seedCar } from './test/fixtures.ts';

function open(hash: string) {
  window.location.hash = hash;
  return render(<App />);
}

async function seedIssue(overrides: Record<string, unknown> = {}) {
  await seedCar();
  await saveIssue({
    id: 'i1',
    vehicleId: 'car-1',
    title: 'Brakes',
    symptoms: 'The brake pedal feels spongy',
    dtcCodes: ['P0217'],
    createdAt: '2026-12-01T08:00:00Z',
    ...overrides,
  });
}

describe('Symptom checker', () => {
  it('shows the urgent message first for a dangerous symptom', async () => {
    const user = userEvent.setup();
    open('#/triage');
    await user.type(await screen.findByLabelText('What is happening?'), 'smoke from the engine');
    await user.click(screen.getByRole('button', { name: 'Check urgency' }));
    const alerts = screen.getAllByRole('alert');
    expect(alerts[0]).toHaveTextContent(/Stop now.*Stop driving/);
    expect(screen.getByText(/possibilities, not a diagnosis/)).toBeInTheDocument();
  });

  it('asks follow-ups for vague text and raises the level on a yes', async () => {
    const user = userEvent.setup();
    open('#/triage');
    await user.type(await screen.findByLabelText('What is happening?'), 'weird noise');
    await user.click(screen.getByRole('button', { name: 'Check urgency' }));
    expect(screen.getByRole('note')).toHaveTextContent(/cannot tell how serious/);
    const question = screen.getByRole('group', { name: /brake pedal feel soft/ });
    await user.click(within(question).getByLabelText('Yes'));
    expect(screen.getAllByRole('alert')[0]).toHaveTextContent(/Stop driving/);
    expect(screen.getByText(/does not give do-it-yourself steps/)).toBeInTheDocument();
  });

  it('labels minor issues as monitor without hiding the caveat', async () => {
    const user = userEvent.setup();
    open('#/triage');
    await user.type(await screen.findByLabelText('What is happening?'), 'wipers streak');
    await user.click(screen.getByRole('button', { name: 'Check urgency' }));
    expect(screen.getAllByRole('note')[0]).toHaveTextContent(/Monitor.*If anything changes/);
  });
});

describe('Issue triage and mechanic brief', () => {
  it('puts triage and serious code warnings above the issue details', async () => {
    await seedIssue();
    open('#/vehicle/car-1/issue/i1');
    const alerts = await screen.findAllByRole('alert');
    expect(alerts[0]).toHaveTextContent(/P0217/);
    expect(alerts[1]).toHaveTextContent(/Stop driving/);
    const heading = screen.getByRole('heading', { name: 'Brakes', level: 2 });
    expect(alerts[1]?.compareDocumentPosition(heading)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('builds a brief with private details hidden until asked', async () => {
    const user = userEvent.setup();
    await seedIssue();
    open('#/vehicle/car-1/issue/i1/brief');
    const brief = await screen.findByRole('article', { name: 'Mechanic brief' });
    expect(brief).toHaveTextContent('Plate');
    expect(brief).not.toHaveTextContent('TEST 1');
    expect(brief).toHaveTextContent(/not instructions to replace parts/);
    await user.click(screen.getByLabelText('Show plate, VIN and names'));
    expect(brief).toHaveTextContent('TEST 1');
  });

  it('copies the brief as text and prints', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    await seedIssue();
    open('#/vehicle/car-1/issue/i1/brief');
    await user.click(await screen.findByRole('button', { name: 'Copy as text' }));
    expect(writeText.mock.calls[0]?.[0]).toMatch(/^Mechanic brief: Brakes/);
    expect(screen.getByRole('status')).toHaveTextContent('Copied');
    writeText.mockRejectedValueOnce(new Error('denied'));
    await user.click(screen.getByRole('button', { name: 'Copy as text' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Could not copy'));
    await user.click(screen.getByRole('button', { name: 'Print or save as PDF' }));
    expect(print).toHaveBeenCalled();
  });

  it('handles a brief for a missing issue', async () => {
    await seedCar();
    open('#/vehicle/car-1/issue/none/brief');
    expect(await screen.findByText('This issue no longer exists.')).toBeInTheDocument();
  });
});
