import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import {
  finalizePayroll,
  generatePayroll,
  getPayrollRun,
  getPayslip,
  listOwnPayslips,
  listPayrollRuns
} from '../services/payroll.service.js';
import { forbidden } from '../utils/httpError.js';
import { parseId } from '../utils/validation.js';

const router = Router();
router.use(requireAuth);

const periodSchema = z.object({
  month: z.coerce.number().int().min(1, 'Choose a month').max(12, 'Choose a month'),
  year: z.coerce.number().int().min(2000, 'Enter a valid year').max(2200, 'Enter a valid year')
});

router.post('/generate', requireRole('ADMIN'), async (req, res) => {
  const { month, year } = periodSchema.parse(req.body);
  const { run, created } = await generatePayroll(month, year);
  res.status(created ? 201 : 200).json(run);
});

router.patch('/:runId/finalize', requireRole('ADMIN'), async (req, res) => {
  res.json(await finalizePayroll(parseId(req.params.runId), req.user.employeeId));
});

router.get('/runs', requireRole('ADMIN'), async (req, res) => {
  res.json(await listPayrollRuns());
});

router.get('/runs/:runId', requireRole('ADMIN'), async (req, res) => {
  res.json(await getPayrollRun(parseId(req.params.runId)));
});

router.get('/me', async (req, res) => {
  res.json(await listOwnPayslips(req.user.employeeId));
});

router.get('/:runId/employee/:employeeId', async (req, res) => {
  const employeeId = parseId(req.params.employeeId);
  const isAdmin = req.user.role === 'ADMIN';
  if (!isAdmin && req.user.employeeId !== employeeId) throw forbidden();
  res.json(await getPayslip(parseId(req.params.runId), employeeId, { finalizedOnly: !isAdmin }));
});

export default router;
