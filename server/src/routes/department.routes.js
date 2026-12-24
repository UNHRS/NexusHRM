import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { conflict, notFound } from '../utils/httpError.js';
import { prisma } from '../utils/prisma.js';
import { parseId, text } from '../utils/validation.js';

const router = Router();
router.use(requireAuth);

const departmentSchema = z.object({ name: text('Department name', 2, 100) });

const include = { _count: { select: { employees: true, jobOpenings: true } } };

router.get('/', async (req, res) => {
  res.json(await prisma.department.findMany({ include, orderBy: { name: 'asc' } }));
});

router.post('/', requireRole('ADMIN'), async (req, res) => {
  res.status(201).json(await prisma.department.create({ data: departmentSchema.parse(req.body), include }));
});

router.put('/:id', requireRole('ADMIN'), async (req, res) => {
  const id = parseId(req.params.id);
  res.json(await prisma.department.update({ where: { id }, data: departmentSchema.parse(req.body), include }));
});

router.delete('/:id', requireRole('ADMIN'), async (req, res) => {
  const id = parseId(req.params.id);
  const department = await prisma.department.findUnique({ where: { id }, include });
  if (!department) throw notFound('Department not found');

  const { employees, jobOpenings } = department._count;
  if (employees > 0 || jobOpenings > 0) {
    throw conflict(`${department.name} still has ${employees} employee(s) and ${jobOpenings} job opening(s). Move them first.`);
  }
  await prisma.department.delete({ where: { id } });
  res.json({ ok: true });
});

export default router;
