import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { recordAudit } from '../utils/audit.js';
import { addDays, startOfLocalDay } from '../utils/dates.js';
import { prisma } from '../utils/prisma.js';
import { optionalDate, optionalId, parseId, text } from '../utils/validation.js';

const router = Router();
router.use(requireAuth);

const announcementSchema = z.object({
  title: text('Title'),
  body: text('Message', 2, 5000),
  departmentId: optionalId,
  // The announcement stays visible until the end of this day.
  expiresAt: optionalDate.transform((date) => (date ? startOfLocalDay(addDays(date, 1)) : null))
});

const include = { postedBy: { select: { fullName: true } }, department: { select: { name: true } } };

router.get('/', async (req, res) => {
  const active = { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] };
  const addressedToUser =
    req.user.role === 'ADMIN' ? {} : { OR: [{ departmentId: null }, { departmentId: req.user.employee.departmentId }] };
  res.json(
    await prisma.announcement.findMany({ where: { AND: [active, addressedToUser] }, include, orderBy: { createdAt: 'desc' } })
  );
});

router.post('/', requireRole('ADMIN'), async (req, res) => {
  const data = announcementSchema.parse(req.body);
  const actorId = req.user.employeeId;
  const announcement = await prisma.$transaction(async (tx) => {
    const created = await tx.announcement.create({ data: { ...data, postedById: actorId }, include });
    await recordAudit(tx, {
      actorId,
      action: 'ANNOUNCEMENT_CREATED',
      targetType: 'Announcement',
      targetId: created.id,
      metadata: { title: created.title }
    });
    return created;
  });
  res.status(201).json(announcement);
});

router.delete('/:id', requireRole('ADMIN'), async (req, res) => {
  const id = parseId(req.params.id);
  await prisma.$transaction(async (tx) => {
    const { title } = await tx.announcement.delete({ where: { id } });
    await recordAudit(tx, {
      actorId: req.user.employeeId,
      action: 'ANNOUNCEMENT_DELETED',
      targetType: 'Announcement',
      targetId: id,
      metadata: { title }
    });
  });
  res.json({ ok: true });
});

export default router;
