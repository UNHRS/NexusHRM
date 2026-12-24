import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { isLateCheckIn, todayDate } from '../utils/dates.js';
import { badRequest, conflict } from '../utils/httpError.js';
import { prisma } from '../utils/prisma.js';
import { employeeSummary } from '../utils/selects.js';
import { dateColumnFilter, dateRangeQuery, optionalInput, id } from '../utils/validation.js';

const router = Router();
router.use(requireAuth);

const include = { employee: { select: employeeSummary } };
const newestFirst = [{ date: 'desc' }, { employee: { fullName: 'asc' } }];
const listQuery = dateRangeQuery.extend({ employeeId: optionalInput(id) });

function todayKey(employeeId) {
  return { employeeId_date: { employeeId, date: todayDate() } };
}

router.post('/check-in', async (req, res) => {
  const { employeeId } = req.user;
  const where = todayKey(employeeId);
  const existing = await prisma.attendance.findUnique({ where });
  if (existing?.checkIn) throw conflict('Already checked in today');

  const now = new Date();
  const entry = { checkIn: now, status: isLateCheckIn(now) ? 'LATE' : 'PRESENT' };
  const attendance = await prisma.attendance.upsert({
    where,
    update: entry,
    create: { ...where.employeeId_date, ...entry },
    include
  });
  res.status(201).json(attendance);
});

router.post('/check-out', async (req, res) => {
  const existing = await prisma.attendance.findUnique({ where: todayKey(req.user.employeeId) });
  if (!existing?.checkIn) throw badRequest('Check in before checking out');
  if (existing.checkOut) throw conflict('Already checked out today');

  res.json(await prisma.attendance.update({ where: { id: existing.id }, data: { checkOut: new Date() }, include }));
});

/** Lists attendance inside a scope; `from` and `to` are optional and inclusive. */
async function listAttendance(scope, query) {
  return prisma.attendance.findMany({ where: { ...scope, date: dateColumnFilter(query) }, include, orderBy: newestFirst });
}

router.get('/me', async (req, res) => {
  res.json(await listAttendance({ employeeId: req.user.employeeId }, dateRangeQuery.parse(req.query)));
});

router.get('/team', requireRole('MANAGER'), async (req, res) => {
  res.json(await listAttendance({ employee: { managerId: req.user.employeeId } }, dateRangeQuery.parse(req.query)));
});

router.get('/all', requireRole('ADMIN'), async (req, res) => {
  const { employeeId, ...range } = listQuery.parse(req.query);
  res.json(await listAttendance({ employeeId }, range));
});

export default router;
