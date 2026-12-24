import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { attendanceTrend, leaveTrend, overview, payrollTrend } from '../services/report.service.js';
import { id, optionalInput } from '../utils/validation.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN', 'MANAGER'));

const trendQuery = z.object({
  months: z.coerce.number().int().min(1, 'months must be 1 to 12').max(12, 'months must be 1 to 12').default(6),
  departmentId: optionalInput(id)
});

/** Managers are limited to their direct reports; admins may filter by department. */
function employeeScope(user, departmentId) {
  return user.role === 'MANAGER' ? { managerId: user.employeeId } : { departmentId };
}

router.get('/overview', async (req, res) => {
  res.json(await overview(req.user.role === 'MANAGER' ? req.user.employeeId : null));
});

router.get('/payroll-trend', requireRole('ADMIN'), async (req, res) => {
  const { months, departmentId } = trendQuery.parse(req.query);
  res.json(await payrollTrend(months, departmentId));
});

router.get('/leave-trend', async (req, res) => {
  const { months, departmentId } = trendQuery.parse(req.query);
  res.json(await leaveTrend(months, employeeScope(req.user, departmentId)));
});

router.get('/attendance-trend', async (req, res) => {
  const { months, departmentId } = trendQuery.parse(req.query);
  res.json(await attendanceTrend(months, employeeScope(req.user, departmentId)));
});

export default router;
