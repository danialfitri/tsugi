import { ServiceItem } from '@tsugi/schema';
import { describe, expect, it } from 'vitest';
import {
  KnowledgeFile,
  createDefaultServiceItems,
  genericSchedules,
  rawGenericSchedules,
} from '../src/index.ts';

describe('generic schedules data', () => {
  it('passes validation and is labelled as generic', () => {
    expect(KnowledgeFile.safeParse(rawGenericSchedules).success).toBe(true);
    expect(genericSchedules.label).toBe("Generic, check your owner's manual");
    expect(genericSchedules.license).toBe('CC-BY-4.0');
  });

  it('covers the agreed starting items', () => {
    const keys = genericSchedules.items.map((item) => item.key);
    for (const key of [
      'engine-oil',
      'air-filter',
      'cabin-filter',
      'spark-plugs',
      'coolant',
      'brake-fluid',
      'transmission-fluid',
      'tyre-rotation',
      'tyre-pressure',
      'battery-check',
      'wipers',
      'timing-drive',
      'ac-service',
    ]) {
      expect(keys).toContain(key);
    }
  });

  it('rejects duplicate keys, missing intervals and unknown fields', () => {
    const first = genericSchedules.items[0];
    const items = [first, first];
    expect(KnowledgeFile.safeParse({ ...genericSchedules, items }).success).toBe(false);
    const noInterval = { ...first, intervalKm: undefined, intervalMonths: undefined };
    expect(KnowledgeFile.safeParse({ ...genericSchedules, items: [noInterval] }).success).toBe(
      false,
    );
    const extra = { ...first, brand: 'Somebody' };
    expect(KnowledgeFile.safeParse({ ...genericSchedules, items: [extra] }).success).toBe(false);
  });
});

describe('createDefaultServiceItems', () => {
  it('creates valid, generic, applicable items for a car', () => {
    const items = createDefaultServiceItems('v1', 'car');
    expect(items.length).toBeGreaterThan(10);
    for (const item of items) {
      expect(ServiceItem.safeParse(item).success).toBe(true);
      expect(item).toMatchObject({ vehicleId: 'v1', applicable: true, genericDefault: true });
    }
    expect(items.map((i) => i.id)).toContain('v1:cabin-filter');
    expect(items.map((i) => i.id)).not.toContain('v1:drive-chain');
  });

  it('gives a motorcycle its own set', () => {
    const ids = createDefaultServiceItems('m1', 'motorcycle').map((i) => i.id);
    expect(ids).toContain('m1:drive-chain');
    expect(ids).not.toContain('m1:cabin-filter');
  });

  it('keeps distance-only and time-only items that way', () => {
    const items = createDefaultServiceItems('v1', 'car');
    const brake = items.find((i) => i.id === 'v1:brake-fluid');
    const tyres = items.find((i) => i.id === 'v1:tyre-rotation');
    expect(brake).not.toHaveProperty('intervalKm');
    expect(tyres).not.toHaveProperty('intervalMonths');
  });
});
