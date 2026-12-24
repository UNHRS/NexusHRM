import { z } from 'zod';
import { startOfLocalDay, addDays, parseDateOnly } from './dates.js';

const MAX_INT = 2_147_483_647;

const emptyToNull = (value) => (value === '' ? null : value);
const emptyToUndefined = (value) => (value === '' || value === null ? undefined : value);

export const id = z.coerce.number({ error: 'Invalid id' }).int('Invalid id').positive('Invalid id').max(MAX_INT, 'Invalid id');

/** A real calendar date in YYYY-MM-DD form, parsed to midnight UTC. */
export const dateOnly = z.iso.date('Enter a valid date (YYYY-MM-DD)').transform(parseDateOnly);

export const text = (label, min = 2, max = 200) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, min > 1 ? `${label} must be at least ${min} characters` : `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

export const optionalText = (label, max = 200) =>
  z.preprocess(emptyToNull, z.string().trim().max(max, `${label} must be at most ${max} characters`).nullish());

export const email = z.string({ error: 'Email is required' }).trim().toLowerCase().pipe(z.email('Enter a valid email address'));

export const optionalId = z.preprocess(emptyToNull, id.nullish());
export const optionalDate = z.preprocess(emptyToNull, dateOnly.nullish());

/** Treats '' and null as "not provided", as sent by blank form inputs. */
export const optionalInput = (schema) => z.preprocess(emptyToUndefined, schema.optional());

export const dateRangeQuery = z.object({ from: optionalInput(dateOnly), to: optionalInput(dateOnly) });

/** Prisma filter for a DATE column; both ends inclusive. */
export function dateColumnFilter({ from, to }) {
  return from || to ? { gte: from, lte: to } : undefined;
}

/** Prisma filter for a timestamp column, covering whole local days. */
export function timestampFilter({ from, to }) {
  if (!from && !to) return undefined;
  return { gte: from && startOfLocalDay(from), lt: to && startOfLocalDay(addDays(to, 1)) };
}

export const parseId = (value) => id.parse(value);
