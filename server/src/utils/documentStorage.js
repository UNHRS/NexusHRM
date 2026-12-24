import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { config } from '../config.js';
import { badRequest } from './httpError.js';
import { parseId } from './validation.js';

// Stored paths are relative to the server folder, wherever it is started from.
const SERVER_ROOT = fileURLToPath(new URL('../../', import.meta.url));
const DOCUMENTS_ROOT = path.resolve(SERVER_ROOT, config.uploadsDir, 'documents');
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.doc', '.docx', '.txt']);

const employeeFolder = (employeeId) => path.join(DOCUMENTS_ROOT, String(employeeId));
const extensionOf = (file) => path.extname(file.originalname).toLowerCase();

export const receiveDocument = multer({
  // Browsers send UTF-8 file names; the default (latin1) garbles Nepali ones.
  defParamCharset: 'utf8',
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (req, file, callback) => {
    if (ALLOWED_EXTENSIONS.has(extensionOf(file))) callback(null, true);
    else callback(badRequest('Upload a PDF, image, Word or text file'));
  },
  storage: multer.diskStorage({
    destination: (req, file, callback) => {
      const folder = employeeFolder(parseId(req.params.id));
      fs.mkdir(folder, { recursive: true }, (error) => callback(error, folder));
    },
    // The original name is kept in the database, never on disk.
    filename: (req, file, callback) => callback(null, `${randomUUID()}${extensionOf(file)}`)
  })
}).single('file');

export function toStoredPath(absolutePath) {
  return path.relative(SERVER_ROOT, absolutePath);
}

/** Resolves a stored path, or returns null if it points outside the documents folder. */
export function resolveStoredPath(storedPath) {
  const absolutePath = path.resolve(SERVER_ROOT, storedPath);
  return absolutePath.startsWith(DOCUMENTS_ROOT + path.sep) ? absolutePath : null;
}

/** Best effort: a file left on disk must not fail a request that has already succeeded. */
async function removeQuietly(target) {
  try {
    await rm(target, { recursive: true, force: true });
  } catch (error) {
    console.error('Could not remove stored document', target, error);
  }
}

export async function removeStoredFile(storedPath) {
  const absolutePath = resolveStoredPath(storedPath);
  if (absolutePath) await removeQuietly(absolutePath);
}

export function removeEmployeeFiles(employeeId) {
  return removeQuietly(employeeFolder(employeeId));
}
