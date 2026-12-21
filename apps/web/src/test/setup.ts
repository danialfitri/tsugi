import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { db } from '../db/db.ts';
import '../i18n.ts';

beforeEach(async () => {
  await db.delete();
  await db.open();
  window.location.hash = '';
});

afterEach(() => {
  cleanup();
});
