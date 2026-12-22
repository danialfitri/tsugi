import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { db } from '../db/db.ts';
import '../i18n.ts';
import { clearWriteFailure } from '../ui/WriteError.tsx';

beforeEach(async () => {
  await db.delete();
  await db.open();
  window.location.hash = '';
  // jsdom cannot make object URLs for blobs read back from storage.
  URL.createObjectURL = vi.fn(() => 'blob:test');
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
  clearWriteFailure();
});
