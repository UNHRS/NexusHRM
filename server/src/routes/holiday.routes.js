import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { todayDate } from '../utils/dates.js';
import { prisma } from '../utils/prisma.js';
import { dateOnly, optionalInput, parseId, text } from '../utils/validation.js';

const router = Router();
router.use(requireAuth);

const holidaySchema = z
  .object({ name: text('Holiday name', 2, 100), date: dateOnly })
  .transform(({ name, date }) => ({ name, date, year: date.getUTCFullYear() }));

const listQuery = z.object({ year: optionalInput(z.coerce.number().int().min(2000).max(2200)), from: optionalInput(dateOnly) });

// ?year= lists a calendar year (the current one by default); ?from= lists everything from a date on.
router.get('/', async (req, res) => {
  const { year, from } = listQuery.parse(req.query);
  const where = from ? { date: { gte: from }, year } : { year: year ?? todayDate().getUTCFullYear() };
  res.json(await prisma.holiday.findMany({ where, orderBy: { date: 'asc' } }));
});

router.post('/', requireRole('ADMIN'), async (req, res) => {
  res.status(201).json(await prisma.holiday.create({ data: holidaySchema.parse(req.body) }));
});

router.put('/:id', requireRole('ADMIN'), async (req, res) => {
  res.json(await prisma.holiday.update({ where: { id: parseId(req.params.id) }, data: holidaySchema.parse(req.body) }));
});

router.delete('/:id', requireRole('ADMIN'), async (req, res) => {
  await prisma.holiday.delete({ where: { id: parseId(req.params.id) } });
  res.json({ ok: true });
});

export default router;
