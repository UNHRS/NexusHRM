import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { applyForLeave, decideLeave, listLeave } from '../services/leave.service.js';
import { dateOnly, optionalText, parseId } from '../utils/validation.js';

const router = Router();
router.use(requireAuth);

const applicationSchema = z
  .object({
    leaveType: z.enum(['SICK', 'CASUAL', 'ANNUAL', 'UNPAID']),
    startDate: dateOnly,
    endDate: dateOnly,
    reason: optionalText('Reason', 1000)
  })
  .refine((body) => body.endDate >= body.startDate, { message: 'End date cannot be before the start date' });

const decisionSchema = z.object({ note: optionalText('Note', 1000) });

router.post('/', async (req, res) => {
  res.status(201).json(await applyForLeave(req.user.employeeId, applicationSchema.parse(req.body)));
});

router.get('/me', async (req, res) => {
  res.json(await listLeave({ employeeId: req.user.employeeId }));
});

router.get('/pending', requireRole('MANAGER', 'ADMIN'), async (req, res) => {
  const team = req.user.role === 'ADMIN' ? {} : { employee: { managerId: req.user.employeeId } };
  res.json(await listLeave({ status: 'PENDING', ...team }, { createdAt: 'asc' }));
});

router.get('/all', requireRole('ADMIN'), async (req, res) => {
  res.json(await listLeave({}));
});

function decisionHandler(status) {
  return async (req, res) => {
    const { note } = decisionSchema.parse(req.body ?? {});
    res.json(await decideLeave(parseId(req.params.id), { status, note }, req.user));
  };
}

router.patch('/:id/approve', requireRole('MANAGER', 'ADMIN'), decisionHandler('APPROVED'));
router.patch('/:id/reject', requireRole('MANAGER', 'ADMIN'), decisionHandler('REJECTED'));

export default router;
