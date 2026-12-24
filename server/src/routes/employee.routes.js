import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { createEmployee, deleteEmployee, getEmployee, listEmployees, updateEmployee } from '../services/employee.service.js';
import { forbidden } from '../utils/httpError.js';
import { dateOnly, email, id, optionalId, optionalInput, optionalText, parseId, text } from '../utils/validation.js';

const router = Router();
router.use(requireAuth);

// Payslip columns hold less than 10^8, and gross pay is the sum of two of these.
const MAX_AMOUNT = 49_999_999.99;

const employeeSchema = z.object({
  fullName: text('Full name'),
  email,
  phone: optionalText('Phone', 30),
  designation: text('Designation'),
  joiningDate: dateOnly,
  departmentId: id,
  managerId: optionalId,
  username: optionalInput(text('Username', 3, 100)),
  password: optionalInput(z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password must be at most 72 characters')),
  role: z.enum(['ADMIN', 'MANAGER', 'EMPLOYEE']).optional(),
  basicSalary: optionalInput(z.coerce.number().positive('Basic salary must be greater than 0').max(MAX_AMOUNT, 'Basic salary is too large')),
  allowances: optionalInput(z.coerce.number().min(0, 'Allowances cannot be negative').max(MAX_AMOUNT, 'Allowances are too large'))
});

const createSchema = employeeSchema
  .refine((body) => Boolean(body.username) === Boolean(body.password), { message: 'A login needs both a username and a password' })
  .refine((body) => body.allowances === undefined || body.allowances === 0 || body.basicSalary !== undefined, {
    message: 'Enter a basic salary before adding allowances'
  });

const updateSchema = employeeSchema.partial();
// What people may change about themselves.
const ownProfileSchema = employeeSchema.pick({ email: true, phone: true }).partial();

router.get('/', async (req, res) => {
  res.json(await listEmployees(req.user));
});

router.get('/:id', async (req, res) => {
  const employeeId = parseId(req.params.id);
  const isAdmin = req.user.role === 'ADMIN';
  const isSelf = req.user.employeeId === employeeId;
  if (!isAdmin && !isSelf && req.user.role !== 'MANAGER') throw forbidden();

  const employee = await getEmployee(employeeId, { includeSalary: isAdmin || isSelf });
  if (!isAdmin && !isSelf && employee.managerId !== req.user.employeeId) throw forbidden();
  res.json(employee);
});

router.post('/', requireRole('ADMIN'), async (req, res) => {
  res.status(201).json(await createEmployee(createSchema.parse(req.body), req.user.employeeId));
});

router.put('/:id', async (req, res) => {
  const employeeId = parseId(req.params.id);
  const isAdmin = req.user.role === 'ADMIN';
  if (!isAdmin && req.user.employeeId !== employeeId) throw forbidden();

  const schema = isAdmin ? updateSchema : ownProfileSchema;
  res.json(await updateEmployee(employeeId, schema.parse(req.body), req.user.employeeId));
});

router.delete('/:id', requireRole('ADMIN'), async (req, res) => {
  await deleteEmployee(parseId(req.params.id), req.user.employeeId);
  res.json({ ok: true });
});

export default router;
