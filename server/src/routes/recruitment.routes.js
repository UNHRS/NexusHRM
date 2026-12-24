import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { prisma } from '../utils/prisma.js';
import { email, id, optionalInput, optionalText, parseId, text } from '../utils/validation.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN', 'MANAGER'));

const jobFields = {
  title: text('Job title'),
  departmentId: id,
  location: text('Location'),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN']),
  status: z.enum(['OPEN', 'ON_HOLD', 'CLOSED']),
  description: optionalText('Description', 5000)
};

const candidateFields = {
  fullName: text('Full name'),
  email,
  phone: optionalText('Phone', 30),
  source: optionalText('Source', 100),
  stage: z.enum(['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED']),
  jobOpeningId: id,
  notes: optionalText('Notes', 5000)
};

// Defaults belong to creation only. On an update a missing field must stay
// unchanged, not be reset to its default.
const createJobSchema = z.object({
  ...jobFields,
  employmentType: jobFields.employmentType.default('FULL_TIME'),
  status: jobFields.status.default('OPEN')
});
const updateJobSchema = z.object(jobFields).partial();
const createCandidateSchema = z.object({ ...candidateFields, stage: candidateFields.stage.default('APPLIED') });
const updateCandidateSchema = z.object(candidateFields).partial();
const candidateQuery = z.object({ jobOpeningId: optionalInput(id) });

const jobInclude = { department: true, _count: { select: { candidates: true } } };
const candidateInclude = { jobOpening: { include: { department: true } } };

router.get('/summary', async (req, res) => {
  const [openJobs, stages] = await Promise.all([
    prisma.jobOpening.count({ where: { status: 'OPEN' } }),
    prisma.candidate.groupBy({ by: ['stage'], _count: true })
  ]);
  const byStage = Object.fromEntries(stages.map((row) => [row.stage, row._count]));
  res.json({
    openJobs,
    totalCandidates: stages.reduce((total, row) => total + row._count, 0),
    interviews: byStage.INTERVIEW ?? 0,
    offers: byStage.OFFER ?? 0,
    hired: byStage.HIRED ?? 0,
    byStage
  });
});

router.get('/jobs', async (req, res) => {
  res.json(await prisma.jobOpening.findMany({ include: jobInclude, orderBy: { createdAt: 'desc' } }));
});

router.post('/jobs', requireRole('ADMIN'), async (req, res) => {
  res.status(201).json(await prisma.jobOpening.create({ data: createJobSchema.parse(req.body), include: jobInclude }));
});

router.put('/jobs/:id', requireRole('ADMIN'), async (req, res) => {
  const where = { id: parseId(req.params.id) };
  res.json(await prisma.jobOpening.update({ where, data: updateJobSchema.parse(req.body), include: jobInclude }));
});

router.delete('/jobs/:id', requireRole('ADMIN'), async (req, res) => {
  // The job's candidates are removed with it by the database.
  await prisma.jobOpening.delete({ where: { id: parseId(req.params.id) } });
  res.json({ ok: true });
});

router.get('/candidates', async (req, res) => {
  const where = candidateQuery.parse(req.query);
  res.json(await prisma.candidate.findMany({ where, include: candidateInclude, orderBy: { createdAt: 'desc' } }));
});

router.post('/candidates', async (req, res) => {
  const data = createCandidateSchema.parse(req.body);
  res.status(201).json(await prisma.candidate.create({ data, include: candidateInclude }));
});

router.put('/candidates/:id', async (req, res) => {
  const where = { id: parseId(req.params.id) };
  res.json(await prisma.candidate.update({ where, data: updateCandidateSchema.parse(req.body), include: candidateInclude }));
});

router.delete('/candidates/:id', requireRole('ADMIN'), async (req, res) => {
  await prisma.candidate.delete({ where: { id: parseId(req.params.id) } });
  res.json({ ok: true });
});

export default router;
