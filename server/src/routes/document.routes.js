import fs from 'node:fs';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { recordAudit } from '../utils/audit.js';
import { addDays, todayDate } from '../utils/dates.js';
import { receiveDocument, removeStoredFile, resolveStoredPath, toStoredPath } from '../utils/documentStorage.js';
import { badRequest, forbidden, notFound } from '../utils/httpError.js';
import { prisma } from '../utils/prisma.js';
import { optionalDate, parseId } from '../utils/validation.js';

const uploadSchema = z.object({
  docType: z.enum(['CITIZENSHIP', 'PASSPORT', 'CONTRACT', 'OFFER_LETTER', 'WORK_PERMIT', 'OTHER'], {
    error: 'Choose a document type'
  }),
  expiryDate: optionalDate
});
const expiringQuery = z.object({ days: z.coerce.number().int().min(1).max(365).default(30) });

function assertCanRead(user, employeeId) {
  if (user.role !== 'ADMIN' && user.employeeId !== employeeId) throw forbidden();
}

async function findDocument(id) {
  const document = await prisma.employeeDocument.findUnique({ where: { id } });
  if (!document) throw notFound('Document not found');
  return document;
}

/** Where a file lives on disk is the server's business. */
function publicDocument({ filePath, ...document }) {
  return document;
}

/** Runs before the upload so that nothing is written for an unknown employee. */
async function requireEmployee(req, res, next) {
  const employee = await prisma.employee.findUnique({ where: { id: parseId(req.params.id) }, select: { id: true, fullName: true } });
  if (!employee) throw notFound('Employee not found');
  req.targetEmployee = employee;
  next();
}

// Mounted at /api/employees/:id/documents
export const employeeDocumentRoutes = Router({ mergeParams: true });
employeeDocumentRoutes.use(requireAuth);

employeeDocumentRoutes.get('/', async (req, res) => {
  const employeeId = parseId(req.params.id);
  assertCanRead(req.user, employeeId);
  const documents = await prisma.employeeDocument.findMany({ where: { employeeId }, orderBy: { uploadedAt: 'desc' } });
  res.json(documents.map(publicDocument));
});

employeeDocumentRoutes.post('/', requireRole('ADMIN'), requireEmployee, receiveDocument, async (req, res) => {
  if (!req.file) throw badRequest('A document file is required');
  const filePath = toStoredPath(req.file.path);
  try {
    const { docType, expiryDate } = uploadSchema.parse(req.body);
    const { id: employeeId, fullName } = req.targetEmployee;
    const document = await prisma.$transaction(async (tx) => {
      const created = await tx.employeeDocument.create({
        data: { employeeId, docType, expiryDate, filePath, fileName: req.file.originalname }
      });
      await recordAudit(tx, {
        actorId: req.user.employeeId,
        action: 'DOCUMENT_UPLOADED',
        targetType: 'EmployeeDocument',
        targetId: created.id,
        metadata: { employeeName: fullName, docType }
      });
      return created;
    });
    res.status(201).json(publicDocument(document));
  } catch (error) {
    await removeStoredFile(filePath);
    throw error;
  }
});

// Mounted at /api/documents
const router = Router();
router.use(requireAuth);

router.get('/expiring', requireRole('ADMIN'), async (req, res) => {
  const { days } = expiringQuery.parse(req.query);
  const today = todayDate();
  const documents = await prisma.employeeDocument.findMany({
    where: { expiryDate: { gte: today, lte: addDays(today, days) } },
    include: { employee: { select: { id: true, fullName: true, department: { select: { name: true } } } } },
    orderBy: { expiryDate: 'asc' }
  });
  res.json(documents.map(publicDocument));
});

router.get('/:id/download', async (req, res) => {
  const document = await findDocument(parseId(req.params.id));
  assertCanRead(req.user, document.employeeId);
  const filePath = resolveStoredPath(document.filePath);
  if (!filePath || !fs.existsSync(filePath)) throw notFound('Stored file not found');
  res.download(filePath, document.fileName);
});

router.delete('/:id', requireRole('ADMIN'), async (req, res) => {
  const document = await findDocument(parseId(req.params.id));
  await prisma.$transaction(async (tx) => {
    await tx.employeeDocument.delete({ where: { id: document.id } });
    await recordAudit(tx, {
      actorId: req.user.employeeId,
      action: 'DOCUMENT_DELETED',
      targetType: 'EmployeeDocument',
      targetId: document.id,
      metadata: { docType: document.docType }
    });
  });
  await removeStoredFile(document.filePath);
  res.json({ ok: true });
});

export default router;
