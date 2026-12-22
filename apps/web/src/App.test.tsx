import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App.tsx';
import { db } from './db/db.ts';
import { seedCar } from './test/fixtures.ts';

function dueRow(name: string): HTMLElement {
  const heading = screen.getByRole('heading', { name, level: 3 });
  const row = heading.closest('li');
  if (!row) throw new Error(`No row for ${name}`);
  return row;
}

describe('Garage', () => {
  it('adds the first vehicle and opens its page', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: /add your first vehicle/i }));
    await user.type(screen.getByLabelText('Make'), 'Example Motors');
    await user.type(screen.getByLabelText('Model'), 'Hatch');
    await user.type(screen.getByLabelText('Year'), '2020');
    await user.type(screen.getByLabelText(/odometer now/i), '42000');
    await user.click(screen.getByRole('button', { name: 'Add to garage' }));
    expect(await screen.findByRole('heading', { name: "What's due next" })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Example Motors Hatch');
    expect(screen.getByText('42,000 km')).toBeInTheDocument();
  });

  it("keeps room for each car's status line while it loads, so the list does not jump", async () => {
    await seedCar();
    const { container } = render(<App />);
    await screen.findByText('Example Motors Hatch');
    // Present from the first paint of the card: a hidden placeholder first, then the real line.
    expect(container.querySelector('.vehicle-card .vehicle-card-meta')).not.toBeNull();
  });

  it('shows form errors instead of saving bad input', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: /add your first vehicle/i }));
    await user.click(screen.getByRole('button', { name: 'Add to garage' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(await db.vehicles.count()).toBe(0);
  });

  it('lists vehicles with a status summary', async () => {
    await seedCar();
    render(<App />);
    expect(await screen.findByText('Example Motors Hatch')).toBeInTheDocument();
    expect(await screen.findByText(/overdue/)).toBeInTheDocument();
  });
});

describe('Vehicle page', () => {
  it('logging a service turns an overdue item good', async () => {
    const user = userEvent.setup();
    await seedCar();
    window.location.hash = '#/vehicle/car-1';
    render(<App />);
    await screen.findByRole('heading', { name: 'Engine oil and filter' });
    expect(within(dueRow('Engine oil and filter')).getByText('Overdue')).toBeInTheDocument();
    await user.click(
      within(dueRow('Engine oil and filter')).getByRole('button', { name: 'Log done' }),
    );
    await user.click(screen.getByRole('button', { name: 'Save service' }));
    await waitFor(() =>
      expect(within(dueRow('Engine oil and filter')).getByText('Good')).toBeInTheDocument(),
    );
    expect(
      screen.getByRole('heading', { name: 'Service history' }).parentElement,
    ).toHaveTextContent('Engine oil and filter');
  });

  it('refuses an odometer reading that goes backwards', async () => {
    const user = userEvent.setup();
    await seedCar();
    window.location.hash = '#/vehicle/car-1';
    render(<App />);
    await user.click(await screen.findByRole('button', { name: /update odometer/i }));
    const field = screen.getByLabelText(/reading/i);
    await user.clear(field);
    await user.type(field, '1000');
    await user.click(screen.getByRole('button', { name: 'Save reading' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/lower than the last one/);
  });

  it('marks an item not applicable and restores it', async () => {
    const user = userEvent.setup();
    await seedCar();
    window.location.hash = '#/vehicle/car-1';
    render(<App />);
    await screen.findByRole('heading', { name: 'Wiper blades' });
    await user.click(within(dueRow('Wiper blades')).getByRole('button', { name: 'Not needed' }));
    expect(await screen.findByText('1 item marked not applicable')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Wiper blades' })).not.toBeInTheDocument();
    await user.click(screen.getByText('1 item marked not applicable'));
    await user.click(screen.getByRole('button', { name: 'Restore' }));
    expect(await screen.findByRole('heading', { name: 'Wiper blades' })).toBeInTheDocument();
  });

  it('edits an interval to match the manual', async () => {
    const user = userEvent.setup();
    await seedCar();
    window.location.hash = '#/vehicle/car-1';
    render(<App />);
    await screen.findByRole('heading', { name: 'Tyre rotation' });
    await user.click(within(dueRow('Tyre rotation')).getByRole('button', { name: 'Interval' }));
    const distance = screen.getByLabelText(/every \(km\)/i);
    await user.clear(distance);
    await user.type(distance, '8000');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(async () =>
      expect((await db.serviceItems.get('car-1:tyre-rotation'))?.intervalKm).toBe(8000),
    );
  });

  it('deletes a vehicle after confirmation', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await seedCar();
    window.location.hash = '#/vehicle/car-1';
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Delete vehicle' }));
    expect(await screen.findByText('Your garage is empty')).toBeInTheDocument();
  });

  it('says so when the vehicle does not exist', async () => {
    window.location.hash = '#/vehicle/missing';
    render(<App />);
    expect(await screen.findByText(/not in your garage/)).toBeInTheDocument();
  });
});

describe('Settings', () => {
  it('says so when a change cannot be saved, instead of failing silently', async () => {
    const user = userEvent.setup();
    vi.spyOn(db.settings, 'put').mockRejectedValue(new Error('QuotaExceededError'));
    window.location.hash = '#/settings';
    render(<App />);
    await user.click(await screen.findByRole('radio', { name: 'Miles' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('That change could not be saved');
    expect(alert).toHaveTextContent('QuotaExceededError');
    await user.click(within(alert).getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText(/could not be saved/)).toBeNull();
  });

  it('saves the unit and currency', async () => {
    const user = userEvent.setup();
    window.location.hash = '#/settings';
    render(<App />);
    await user.click(await screen.findByRole('radio', { name: 'Miles' }));
    await user.selectOptions(screen.getByLabelText('Currency'), 'MYR');
    await waitFor(async () =>
      expect(await db.settings.get('app')).toMatchObject({ distanceUnit: 'mi', currency: 'MYR' }),
    );
    expect(screen.getByRole('heading', { name: /safety/i })).toBeInTheDocument();
  });

  it('imports a valid export file after confirmation', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    window.location.hash = '#/settings';
    render(<App />);
    const file = new File(
      [JSON.stringify({ schemaVersion: 1, exportedAt: '2026-12-21T05:00:00Z', data: {} })],
      'export.json',
      { type: 'application/json' },
    );
    await user.upload(await screen.findByLabelText('Export file to import'), file);
    expect(await screen.findByRole('status')).toHaveTextContent('Imported 0 vehicles.');
  });

  it('says the export failed, not that a change could not be saved', async () => {
    const user = userEvent.setup();
    await seedCar();
    vi.spyOn(db.weeklyChecks, 'toArray').mockRejectedValue(new Error('storage blocked'));
    window.location.hash = '#/settings';
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Export data' }));
    expect(await screen.findByText(/The export could not be made/)).toBeInTheDocument();
  });

  it('refuses a file too big to be an export without reading it', async () => {
    const user = userEvent.setup();
    await seedCar();
    window.location.hash = '#/settings';
    render(<App />);
    const file = new File(['{}'], 'huge.json', { type: 'application/json' });
    Object.defineProperty(file, 'size', { value: 600 * 1024 * 1024 });
    const text = vi.spyOn(file, 'text');
    await user.upload(await screen.findByLabelText('Export file to import'), file);
    expect(await screen.findByText(/too big to be a Tsugi export/)).toBeInTheDocument();
    expect(text).not.toHaveBeenCalled();
    expect(await db.vehicles.count()).toBe(1);
  });

  it('warns before an import removes photos or plates the file does not have', async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await seedCar();
    const car = await db.vehicles.toArray();
    await db.vehicles.update(car[0]?.id ?? '', { private: { plate: 'TEST 1' } });
    await db.photos.add({
      id: 'p1',
      vehicleId: car[0]?.id ?? '',
      name: 'photo.jpg',
      mimeType: 'image/jpeg',
      width: 1,
      height: 1,
      bytes: 1,
      createdAt: '2026-12-22T00:00:00.000Z',
      data: new ArrayBuffer(1),
    });
    window.location.hash = '#/settings';
    render(<App />);
    const file = new File(
      [JSON.stringify({ schemaVersion: 2, exportedAt: '2026-12-22T00:00:00Z', data: {} })],
      'export.json',
      { type: 'application/json' },
    );
    await user.upload(await screen.findByLabelText('Export file to import'), file);
    await waitFor(() => expect(confirm).toHaveBeenCalled());
    const text = String(confirm.mock.calls[0]?.[0]);
    expect(text).toMatch(/photos on this device will be removed/);
    expect(text).toMatch(/plates or VINs/);
    expect(await db.photos.count()).toBe(1);
  });

  it('explains a broken file in plain words and changes nothing', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await seedCar();
    window.location.hash = '#/settings';
    render(<App />);
    const file = new File(['{"schemaVersion": 2, "data": {"vehicles": [{"id": 5}]}}'], 'bad.json', {
      type: 'application/json',
    });
    await user.upload(await screen.findByLabelText('Export file to import'), file);
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not be imported/);
    expect(screen.getByText('Technical details')).toBeInTheDocument();
    expect(await db.vehicles.count()).toBe(1);
  });
});

describe('Focus and titles', () => {
  it('keeps Tab inside an open sheet and names the tab after the screen', async () => {
    const user = userEvent.setup();
    await seedCar();
    const id = (await db.vehicles.toArray())[0]?.id ?? '';
    window.location.hash = `#/vehicle/${id}`;
    render(<App />);
    await screen.findByRole('heading', { name: "What's due next" });
    await waitFor(() => expect(document.title).toMatch(/· Tsugi$/));
    await user.click(screen.getByRole('button', { name: /update odometer/i }));
    const dialog = await screen.findByRole('dialog');
    for (let i = 0; i < 8; i++) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
    await user.tab({ shift: true });
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });
});
