import { z } from 'zod';

/**
 * Zod can speed up parsing by compiling code with `new Function`, which a strict Content
 * Security Policy blocks (and Firefox reports as an error). Tsugi never needs that speed, so
 * it is switched off for everything that uses these schemas.
 */
z.config({ jitless: true });
