import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App.tsx';
import { db } from './db/db.ts';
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
    redFlags: { kind: 'none' },
    ...overrides,
  });
}

const RESULT_LEVELS = /^(Stop now|Get checked soon|Monitor)$/;

describe('Symptom checker', () => {
  it('shows no result until the safety check is answered, whatever is typed', async () => {
    const user = userEvent.setup();
    open('#/triage');
    const check = await screen.findByRole('group', { name: /Safety first/ });
    await user.type(screen.getByLabelText('What is happening?'), 'wipers streak');
    expect(screen.queryByText(RESULT_LEVELS)).not.toBeInTheDocument();
    expect(screen.getByText(/Answer the safety check first:/)).toBeInTheDocument();
    await user.click(within(check).getByLabelText('None of these'));
    expect(screen.getByRole('note', { name: '' })).toBeInTheDocument();
    expect(screen.getAllByRole('note')[0]).toHaveTextContent(/Monitor.*cannot confirm/);
    expect(screen.getByRole('heading', { name: 'If it gets worse' })).toBeInTheDocument();
  });

  it('a red flag means stop now even when the text is minor, and the alert comes first', async () => {
    const user = userEvent.setup();
    open('#/triage');
    await user.type(await screen.findByLabelText('What is happening?'), 'just a squeaky door');
    await user.click(screen.getByLabelText('Fuel smell or fuel leaking'));
    const alert = screen.getAllByRole('alert')[0];
    expect(alert).toHaveTextContent(/Stop now.*Stop driving/);
    const check = screen.getByRole('group', { name: /Safety first/ });
    expect(alert?.compareDocumentPosition(check)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.queryByRole('heading', { name: 'If it gets worse' })).not.toBeInTheDocument();
  });

  it('"None of these" and "Not sure" clear the danger signs, and the other way round', async () => {
    const user = userEvent.setup();
    open('#/triage');
    await user.click(await screen.findByLabelText('Smoke, flames or a burning smell'));
    await user.click(screen.getByLabelText('Not sure'));
    expect(screen.getByLabelText('Smoke, flames or a burning smell')).not.toBeChecked();
    expect(screen.getAllByRole('note')[0]).toHaveTextContent(/Get checked soon/);
    expect(screen.getByRole('heading', { name: 'A few questions' })).toBeInTheDocument();
    await user.click(screen.getByLabelText('Steering heavy, loose or not responding'));
    expect(screen.getByLabelText('Not sure')).not.toBeChecked();
    expect(screen.getAllByRole('alert')[0]).toHaveTextContent(/Stop driving/);
    await user.click(screen.getByLabelText('Steering heavy, loose or not responding'));
    expect(screen.getByText(/Answer the safety check first:/)).toBeInTheDocument();
  });

  it('text can raise the level but never lower it', async () => {
    const user = userEvent.setup();
    open('#/triage');
    await user.click(await screen.findByLabelText('None of these'));
    await user.type(screen.getByLabelText('What is happening?'), 'smoke from the engine');
    expect(screen.getAllByRole('alert')[0]).toHaveTextContent(/Stop now/);
  });

  it('"It got worse" reopens the safety check', async () => {
    const user = userEvent.setup();
    open('#/triage');
    await user.click(await screen.findByLabelText('None of these'));
    await user.click(screen.getByRole('button', { name: /It got worse/ }));
    expect(screen.getByLabelText('None of these')).not.toBeChecked();
    expect(screen.getByLabelText('Brakes weak, soft or not stopping the car')).toHaveFocus();
    expect(screen.getByText(/Answer the safety check first:/)).toBeInTheDocument();
  });

  it('can be used with the keyboard alone', async () => {
    const user = userEvent.setup();
    open('#/triage');
    await screen.findByRole('group', { name: /Safety first/ });
    const first = screen.getByLabelText('Brakes weak, soft or not stopping the car');
    first.focus();
    await user.keyboard(' ');
    expect(first).toBeChecked();
    expect(screen.getAllByRole('alert')[0]).toHaveTextContent(/Stop now/);
    await user.tab();
    expect(screen.getByLabelText('Steering heavy, loose or not responding')).toHaveFocus();
  });
});

describe('Issue triage and mechanic brief', () => {
  it('puts the serious code warning and a stop result above the issue details', async () => {
    await seedIssue();
    open('#/vehicle/car-1/issue/i1');
    const alerts = await screen.findAllByRole('alert');
    expect(alerts[0]).toHaveTextContent(/P0217/);
    expect(alerts[1]).toHaveTextContent(/Stop driving/);
    const heading = screen.getByRole('heading', { name: 'Brakes', level: 2 });
    expect(alerts[1]?.compareDocumentPosition(heading)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('asks the safety check first on an issue saved without it, and saves the answer', async () => {
    const user = userEvent.setup();
    await seedIssue({
      symptoms: 'Wipers streak',
      dtcCodes: [],
      redFlags: undefined,
      title: 'Wipers',
    });
    open('#/vehicle/car-1/issue/i1');
    expect(await screen.findByText(/Answer the safety check first:/)).toBeInTheDocument();
    expect(screen.queryByText(RESULT_LEVELS)).not.toBeInTheDocument();
    await user.click(screen.getByLabelText('Wheel or tyre loose, bulging or damaged'));
    await waitFor(async () =>
      expect((await db.issues.get('i1'))?.redFlags).toEqual({
        kind: 'flags',
        flags: ['wheel-tyre'],
      }),
    );
    expect((await screen.findAllByRole('alert'))[0]).toHaveTextContent(/Stop now/);
  });

  it('tells the user when the safety answer cannot be saved', async () => {
    const user = userEvent.setup();
    await seedIssue({ redFlags: undefined, dtcCodes: [] });
    vi.spyOn(db.issues, 'put').mockRejectedValue(new Error('storage blocked'));
    open('#/vehicle/car-1/issue/i1');
    await user.click(await screen.findByLabelText('None of these'));
    expect(await screen.findByText(/That change could not be saved/)).toBeInTheDocument();
  });

  it('shows a saved answer as one line that can be changed', async () => {
    const user = userEvent.setup();
    await seedIssue({ symptoms: 'Wipers streak', dtcCodes: [], title: 'Wipers' });
    open('#/vehicle/car-1/issue/i1');
    expect(await screen.findByText('none of the danger signs.')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /Safety first/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Change answer' }));
    await user.click(screen.getByLabelText('Not sure'));
    await waitFor(async () =>
      expect((await db.issues.get('i1'))?.redFlags).toEqual({ kind: 'unsure' }),
    );
    expect(await screen.findByText('not sure.')).toBeInTheDocument();
  });

  it('"It got worse" on an issue clears the saved answer', async () => {
    const user = userEvent.setup();
    await seedIssue({ symptoms: 'Wipers streak', dtcCodes: [], title: 'Wipers' });
    open('#/vehicle/car-1/issue/i1');
    await user.click(await screen.findByRole('button', { name: /It got worse/ }));
    await waitFor(async () => expect((await db.issues.get('i1'))?.redFlags).toBeUndefined());
  });

  it('builds a brief with the safety answer and private details hidden until asked', async () => {
    const user = userEvent.setup();
    await seedIssue();
    open('#/vehicle/car-1/issue/i1/brief');
    const brief = await screen.findByRole('article', { name: 'Mechanic brief' });
    expect(brief).toHaveTextContent('Owner reported none of the listed danger signs.');
    expect(brief).toHaveTextContent('Plate');
    expect(brief).not.toHaveTextContent('TEST 1');
    expect(brief).toHaveTextContent(/not instructions to replace parts/);
    await user.click(screen.getByLabelText('Show plate, VIN and names'));
    expect(brief).toHaveTextContent('TEST 1');
  });

  it('asks the safety check on the brief page when it was never answered', async () => {
    const user = userEvent.setup();
    await seedIssue({ redFlags: undefined });
    open('#/vehicle/car-1/issue/i1/brief');
    expect(await screen.findByText(/Answer the safety check first:/)).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Mechanic brief' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copy as text' })).not.toBeInTheDocument();
    await user.click(screen.getByLabelText('Not sure'));
    const brief = await screen.findByRole('article', { name: 'Mechanic brief' });
    expect(brief).toHaveTextContent(/not sure whether any danger sign/);
  });

  it('a stop-level fault code raises the result even when the text sounds minor', async () => {
    await seedIssue({ title: 'Wipers', symptoms: 'Wipers streak a little', dtcCodes: ['P0217'] });
    open('#/vehicle/car-1/issue/i1');
    expect(await screen.findByText('Stop now')).toBeInTheDocument();
    open('#/vehicle/car-1/issue/i1/brief');
    expect(await screen.findByRole('article', { name: 'Mechanic brief' })).toHaveTextContent(
      /Stop driving as soon as it is safe/,
    );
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
