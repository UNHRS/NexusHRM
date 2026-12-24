import multer from 'multer';
import { ZodError } from 'zod';
import { HttpError } from '../utils/httpError.js';

const PRISMA_ERRORS = {
  P2002: [409, 'A record with that value already exists'],
  P2003: [400, 'A related record does not exist or is still in use'],
  P2025: [404, 'Record not found']
};

export function routeNotFound(req, res) {
  res.status(404).json({ error: 'Route not found' });
}

/** Maps an error to the status and message a client is allowed to see. */
function toResponse(err) {
  if (err instanceof HttpError) return [err.status, err.message];
  if (err instanceof ZodError) return [400, err.issues[0]?.message || 'Invalid request'];
  if (err instanceof multer.MulterError) {
    return err.code === 'LIMIT_FILE_SIZE' ? [413, 'The file is larger than 10 MB'] : [400, 'Invalid file upload'];
  }
  if (PRISMA_ERRORS[err?.code]) return PRISMA_ERRORS[err.code];
  // Errors raised by Express itself, such as malformed JSON.
  if (err?.expose && err.status < 500) return [err.status, 'Invalid request'];
  return [500, 'Internal server error'];
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const [status, error] = toResponse(err);
  if (status >= 500) console.error(err);
  res.status(status).json({ error });
}
