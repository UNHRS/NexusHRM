import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { prisma } from '../utils/prisma.js';
import { dateRangeQuery, id, optionalInput, timestampFilter } from '../utils/validation.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN'));

const auditQuery = dateRangeQuery.extend({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  targetType: optionalInput(z.string()),
  actorId: optionalInput(id)
});

router.get('/', async (req, res) => {
  const { page, pageSize, targetType, actorId, from, to } = auditQuery.parse(req.query);
  const where = { targetType, actorId, createdAt: timestampFilter({ from, to }) };
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: { actor: { select: { fullName: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize
    }),
    prisma.auditLog.count({ where })
  ]);
  res.json({ items, total, page, pageSize, pages: Math.max(1, Math.ceil(total / pageSize)) });
});

export default router;
