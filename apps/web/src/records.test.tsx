import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App.tsx';
import { db } from './db/db.ts';
import { addRegisterEntry, saveIssue } from './db/records.ts';
import * as photos from './lib/photos.ts';
import { seedCar } from './test/fixtures.ts';

function row<T>(list: T[], index: number): T {
  const item = list[index];
  if (item === undefined) throw new Error(`No item ${index}`);
  return item;
}

function open(hash: string) {
  window.location.hash = hash;
  return render(<App />);
}

describe('Vehicle tools', () => {
  it('links to every record screen', async () => {
    await seedCar();
    open('#/vehicle/car-1');
    const nav = await screen.findByRole('navigation', { name: 'Records' });
    for (const name of [/fluids & parts/i, /weekly check/i, /issues/i, /add past services/i]) {
      expect(within(nav).getByRole('link', { name })).toBeInTheDocument();
    }
  });
});

describe('Fluids and parts register', () => {
  it('records a fluid with the manual value the user typed', async () => {
    const user = userEvent.setup();
    await seedCar();
    open('#/vehicle/car-1/register');
    await user.click(await screen.findByRole('button', { name: 'Add fluid or part' }));
    expect(screen.getByRole('note')).toHaveTextContent(/never says a product is right/);
    await user.type(screen.getByLabelText('Brand'), 'Sample Oil Co');
    await user.type(screen.getByLabelText('Type or spec'), '5W-30');
    await user.type(screen.getByLabelText('Amount (optional)'), '3.5');
    await user.type(screen.getByLabelText(/owner's manual says/i), '3.5 L with filter');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Sample Oil Co · 5W-30')).toBeInTheDocument();
    expect(screen.getByText('Manual: 3.5 L with filter')).toBeInTheDocument();
    expect((await db.registerEntries.toArray())[0]).toMatchObject({
      quantity: 3.5,
      unit: 'litres',
    });
  });

  it('warns before mixing DOT 5 into a DOT 4 system', async () => {
    const user = userEvent.setup();
    await seedCar();
    await addRegisterEntry({
      id: 'old',
      vehicleId: 'car-1',
      category: 'brake-fluid',
      spec: 'DOT 4',
      date: '2025-01-01',
      odometerKm: 41_000,
    });
    open('#/vehicle/car-1/register');
    await user.click(await screen.findByRole('button', { name: 'Add fluid or part' }));
    await user.selectOptions(screen.getByLabelText('What'), 'brake-fluid');
    await user.type(screen.getByLabelText('Type or spec'), 'DOT 5');
    const alerts = await screen.findAllByRole('alert');
    expect(alerts[0]).toHaveTextContent(/must never be mixed/);
  });

  it('stores tyre details and shows the tyre age', async () => {
    const user = userEvent.setup();
    await seedCar();
    open('#/vehicle/car-1/register');
    await user.click(await screen.findByRole('button', { name: 'Add fluid or part' }));
    await user.selectOptions(screen.getByLabelText('What'), 'tyres');
    expect(screen.getByLabelText('Unit')).toHaveValue('pieces');
    await user.type(screen.getByLabelText('Size'), '195/65 R15');
    await user.type(screen.getByLabelText('DOT date code'), '0118');
    await user.type(screen.getByLabelText('Front pressure (psi)'), '32');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText(/195\/65 R15 · Made 0118/)).toBeInTheDocument();
    expect(screen.getByText(/32 psi/)).toBeInTheDocument();
    expect(screen.getByText(/years old/)).toBeInTheDocument();
    const stored = (await db.registerEntries.toArray())[0];
    expect(stored?.tyre?.pressureFrontKpa).toBeCloseTo(220.6, 0);
  });

  it('deletes an entry after confirming', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await seedCar();
    await addRegisterEntry({
      id: 'e',
      vehicleId: 'car-1',
      category: 'wipers',
      date: '2025-01-01',
      odometerKm: 41_000,
      cost: 20,
      currency: 'USD',
    });
    open('#/vehicle/car-1/register');
    await user.click(await screen.findByRole('button', { name: 'Delete entry' }));
    await waitFor(async () => expect(await db.registerEntries.count()).toBe(0));
  });

  it('tells the user when deleting an entry fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await seedCar();
    await addRegisterEntry({
      id: 'e',
      vehicleId: 'car-1',
      category: 'wipers',
      date: '2025-01-01',
      odometerKm: 41_000,
    });
    vi.spyOn(db.registerEntries, 'delete').mockRejectedValue(new Error('storage blocked'));
    open('#/vehicle/car-1/register');
    await user.click(await screen.findByRole('button', { name: 'Delete entry' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That change could not be saved');
    expect(await db.registerEntries.count()).toBe(1);
  });

  it('adds a receipt photo through the picker', async () => {
    const user = userEvent.setup();
    vi.spyOn(photos, 'preparePhoto').mockResolvedValue({
      meta: {
        id: 'p1',
        vehicleId: 'car-1',
        name: 'receipt.jpg',
        mimeType: 'image/jpeg',
        width: 1,
        height: 1,
        bytes: 1,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
      blob: new Blob([new Uint8Array([1])], { type: 'image/jpeg' }),
    });
    await seedCar();
    open('#/vehicle/car-1/register');
    await user.click(await screen.findByRole('button', { name: 'Add fluid or part' }));
    const file = new File([new Uint8Array([1])], 'receipt.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText('Add receipt photo'), file);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(async () =>
      expect((await db.registerEntries.toArray())[0]?.attachments).toHaveLength(1),
    );
  });

  it('reports a photo that cannot be processed', async () => {
    const user = userEvent.setup();
    vi.spyOn(photos, 'preparePhoto').mockRejectedValue(new Error('broken'));
    await seedCar();
    open('#/vehicle/car-1/register');
    await user.click(await screen.findByRole('button', { name: 'Add fluid or part' }));
    await user.upload(
      screen.getByLabelText('Add receipt photo'),
      new File(['x'], 'x.jpg', { type: 'image/jpeg' }),
    );
    expect(await screen.findByText(/could not be added/)).toBeInTheDocument();
  });
});

describe('Quick backfill', () => {
  it('saves several past services and skips empty rows', async () => {
    const user = userEvent.setup();
    await seedCar();
    open('#/vehicle/car-1/backfill');
    const rows = await screen.findAllByRole('group', { name: /service \d/i });
    await user.type(within(row(rows, 0)).getByLabelText('Date'), '2025-03-01');
    await user.type(within(row(rows, 0)).getByLabelText(/odometer/i), '45000');
    await user.type(within(row(rows, 1)).getByLabelText('Date'), '2025-09-01');
    await user.type(within(row(rows, 1)).getByLabelText(/odometer/i), '48000');
    await user.click(screen.getByRole('button', { name: 'Save all' }));
    await waitFor(async () => expect(await db.serviceRecords.count()).toBe(2));
    expect(window.location.hash).toBe('#/vehicle/car-1');
  });

  it('names the row with a problem and saves nothing', async () => {
    const user = userEvent.setup();
    await seedCar();
    open('#/vehicle/car-1/backfill');
    await user.click(await screen.findByRole('button', { name: 'Add another row' }));
    const rows = screen.getAllByRole('group', { name: /service \d/i });
    expect(rows).toHaveLength(4);
    await user.type(within(row(rows, 1)).getByLabelText('Date'), '2025-03-01');
    await user.click(screen.getByRole('button', { name: 'Save all' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/^Row 2: odometerKm/);
    expect(await db.serviceRecords.count()).toBe(0);
  });

  it('asks for at least one row and lets rows be removed', async () => {
    const user = userEvent.setup();
    await seedCar();
    open('#/vehicle/car-1/backfill');
    await user.click(row(await screen.findAllByRole('button', { name: 'Remove this row' }), 0));
    expect(screen.getAllByRole('group', { name: /service \d/i })).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Save all' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/at least one row/);
  });
});

describe('Weekly check', () => {
  async function answerAll(user: ReturnType<typeof userEvent.setup>, attention: string[]) {
    for (const group of await screen.findAllByRole('group')) {
      const name = group.querySelector('legend')?.textContent ?? '';
      if (name === 'When it happens') continue;
      const choice = attention.includes(name) ? 'Needs attention' : 'OK';
      await user.click(within(group).getByLabelText(choice));
    }
  }

  it('requires every item to be marked', async () => {
    const user = userEvent.setup();
    await seedCar();
    open('#/vehicle/car-1/check');
    await user.click(await screen.findByRole('button', { name: 'Save check' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Mark every item/);
  });

  it('logs an all-clear check', async () => {
    const user = userEvent.setup();
    await seedCar();
    open('#/vehicle/car-1/check');
    await answerAll(user, []);
    await user.click(screen.getByRole('button', { name: 'Save check' }));
    expect(await screen.findByText(/Nothing was flagged/)).toBeInTheDocument();
    expect(await screen.findByText('0 flagged')).toBeInTheDocument();
  });

  it('flags problems and opens an issue from them', async () => {
    const user = userEvent.setup();
    await seedCar();
    open('#/vehicle/car-1/check');
    await answerAll(user, ['Lights', 'Warning lights']);
    await user.click(screen.getByRole('button', { name: 'Save check' }));
    expect(await screen.findByText(/Needs attention: Lights, Warning lights/)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/warning light is on/i);
    // The same safety check as a new issue: nothing to open until it is answered.
    expect(screen.queryByRole('button', { name: 'Open an issue' })).not.toBeInTheDocument();
    expect(screen.getByText(/Answer the safety check first:/)).toBeInTheDocument();
    await user.click(screen.getByLabelText('None of these'));
    expect(screen.getByRole('heading', { name: 'If it gets worse' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open an issue' }));
    await waitFor(() => expect(window.location.hash).toMatch(/#\/vehicle\/car-1\/issue\//));
    const issue = (await db.issues.toArray())[0];
    expect(issue?.symptoms).toBe('Lights, Warning lights');
    expect(issue?.redFlags).toEqual({ kind: 'none' });
    expect((await db.weeklyChecks.toArray())[0]?.issueId).toBe(issue?.id);
  });
});

describe('Issues', () => {
  it('creates an issue, adds a note and changes status', async () => {
    const user = userEvent.setup();
    await seedCar();
    open('#/vehicle/car-1/issues');
    expect(await screen.findByText('No issues recorded.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'New issue' }));
    await user.type(screen.getByLabelText('Short title'), 'Squeal');
    await user.type(screen.getByLabelText('What happens'), 'Squeals when braking gently');
    await user.click(screen.getByLabelText('Braking'));
    await user.type(screen.getByLabelText(/fault codes/i), 'p0301, P0420');
    await user.click(screen.getByRole('button', { name: 'Save issue' }));
    expect(await screen.findByText(/Answer the safety check first:/)).toBeInTheDocument();
    await user.click(screen.getByLabelText('Not sure'));
    await user.click(screen.getByRole('button', { name: 'Save issue' }));
    expect(await screen.findByRole('heading', { name: 'Squeal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'P0301' })).toHaveAttribute(
      'href',
      '#/learn/dtc/P0301',
    );
    await user.type(screen.getByLabelText('Add a dated note'), 'Louder in the rain');
    await user.click(screen.getByRole('button', { name: 'Add note' }));
    expect(await screen.findByText('Louder in the rain')).toBeInTheDocument();
    await user.click(screen.getByLabelText('Resolved'));
    await waitFor(async () => expect((await db.issues.toArray())[0]?.status).toBe('resolved'));
  });

  it('tells the user when a timeline note cannot be saved, and keeps the typed note', async () => {
    const user = userEvent.setup();
    await seedCar();
    await saveIssue({
      id: 'i1',
      vehicleId: 'car-1',
      title: 'Rattle',
      symptoms: 'Rattle over bumps',
      createdAt: '2026-12-01T08:00:00Z',
      redFlags: { kind: 'none' },
    });
    open('#/vehicle/car-1/issue/i1');
    await user.type(await screen.findByLabelText('Add a dated note'), 'Checked the exhaust');
    vi.spyOn(db.issues, 'put').mockRejectedValue(new Error('storage blocked'));
    await user.click(screen.getByRole('button', { name: 'Add note' }));
    expect(await screen.findByText(/That change could not be saved/)).toBeInTheDocument();
    expect(screen.getByLabelText('Add a dated note')).toHaveValue('Checked the exhaust');
  });

  it('edits and deletes an issue', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await seedCar();
    open('#/vehicle/car-1/issues');
    await user.click(await screen.findByRole('button', { name: 'New issue' }));
    await user.type(screen.getByLabelText('Short title'), 'Rattle');
    await user.type(screen.getByLabelText('What happens'), 'Rattle over bumps');
    await user.click(screen.getByLabelText('None of these'));
    await user.click(screen.getByRole('button', { name: 'Save issue' }));
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByLabelText('None of these')).toBeChecked();
    const title = screen.getByLabelText('Short title');
    await user.clear(title);
    await user.type(title, 'Rattle at rear');
    await user.type(screen.getByLabelText('First noticed'), '2026-11-01');
    await user.click(screen.getByRole('button', { name: 'Save issue' }));
    expect(await screen.findByRole('heading', { name: 'Rattle at rear' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(window.location.hash).toBe('#/vehicle/car-1/issues'));
    expect(await db.issues.count()).toBe(0);
  });

  it('shows a friendly message for a missing issue or vehicle', async () => {
    await seedCar();
    open('#/vehicle/car-1/issue/nope');
    expect(await screen.findByText('This issue no longer exists.')).toBeInTheDocument();
  });

  it('shows not found for an unknown vehicle', async () => {
    open('#/vehicle/ghost/issues');
    expect(await screen.findByText('This vehicle is not in your garage.')).toBeInTheDocument();
  });
});
