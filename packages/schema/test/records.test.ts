import { describe, expect, it } from 'vitest';
import { FluidEntry, Issue, OdometerReading, ServiceItem, ServiceRecord } from '../src/index.ts';
import {
  fluidInput,
  issueInput,
  odometerInput,
  serviceItemInput,
  serviceRecordInput,
} from './fixtures.ts';

describe('ServiceItem', () => {
  it('fills defaults', () => {
    const item = ServiceItem.parse(serviceItemInput);
    expect(item).toMatchObject({
      applicable: true,
      genericDefault: false,
      safetyLevel: 'diy-ok',
      notes: '',
    });
  });

  it('accepts distance-only and time-only items', () => {
    const { intervalMonths: _m, ...distanceOnly } = serviceItemInput;
    const { intervalKm: _k, ...timeOnly } = serviceItemInput;
    expect(ServiceItem.safeParse(distanceOnly).success).toBe(true);
    expect(ServiceItem.safeParse(timeOnly).success).toBe(true);
  });

  it('requires at least one interval', () => {
    const { intervalKm: _k, intervalMonths: _m, ...noInterval } = serviceItemInput;
    const result = ServiceItem.safeParse(noInterval);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/distance interval, a time interval/);
  });

  it.each([
    ['zero distance interval', { intervalKm: 0 }],
    ['fractional months', { intervalMonths: 1.5 }],
    ['unknown safety level', { safetyLevel: 'dangerous' }],
  ])('rejects %s', (_label, override) => {
    expect(ServiceItem.safeParse({ ...serviceItemInput, ...override }).success).toBe(false);
  });
});

describe('ServiceRecord', () => {
  it('accepts a record with cost, currency and attachments', () => {
    const record = ServiceRecord.parse({
      ...serviceRecordInput,
      cost: 180,
      currency: 'MYR',
      performedBy: 'Self',
      attachments: [{ id: 'a1', name: 'receipt.jpg', mimeType: 'image/jpeg' }],
    });
    expect(record.attachments).toHaveLength(1);
    expect(record.notes).toBe('');
  });

  it.each([
    ['lower-case currency', { currency: 'myr' }],
    ['negative cost', { cost: -5 }],
    ['attachment without a name', { attachments: [{ id: 'a1', name: '', mimeType: 'x' }] }],
  ])('rejects %s', (_label, override) => {
    expect(ServiceRecord.safeParse({ ...serviceRecordInput, ...override }).success).toBe(false);
  });
});

describe('FluidEntry', () => {
  it('accepts every fluid type', () => {
    for (const type of FluidEntry.shape.type.options) {
      expect(FluidEntry.safeParse({ ...fluidInput, type }).success).toBe(true);
    }
  });

  it('keeps viscosity and the manual value the user typed', () => {
    const entry = FluidEntry.parse({
      ...fluidInput,
      viscosity: '0W-20',
      manualValue: '3.5 L with filter',
    });
    expect(entry.viscosity).toBe('0W-20');
    expect(entry.manualValue).toBe('3.5 L with filter');
  });

  it.each([
    ['zero quantity', { quantity: 0 }],
    ['unknown unit', { unit: 'gallons' }],
    ['unknown type', { type: 'blinker-fluid' }],
  ])('rejects %s', (_label, override) => {
    expect(FluidEntry.safeParse({ ...fluidInput, ...override }).success).toBe(false);
  });
});

describe('Issue and OdometerReading', () => {
  it('accepts an issue and defaults to open with no photos', () => {
    const issue = Issue.parse(issueInput);
    expect(issue.status).toBe('open');
    expect(issue.photos).toEqual([]);
  });

  it('rejects an issue without symptoms or with a date-only timestamp', () => {
    expect(Issue.safeParse({ ...issueInput, symptoms: '' }).success).toBe(false);
    expect(Issue.safeParse({ ...issueInput, createdAt: '2026-12-01' }).success).toBe(false);
  });

  it('accepts a reading and rejects a negative one', () => {
    expect(OdometerReading.safeParse(odometerInput).success).toBe(true);
    expect(OdometerReading.safeParse({ ...odometerInput, odometerKm: -1 }).success).toBe(false);
  });
});
