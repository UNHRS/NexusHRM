import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from '../utils/httpError.js';
import { prisma } from '../utils/prisma.js';

function readToken(req) {
  const [scheme, bearerToken] = (req.headers.authorization || '').split(' ');
  return scheme === 'Bearer' && bearerToken ? bearerToken : req.cookies?.token;
}

function verifyToken(token) {
  try {
    return jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Invalid session');
  }
}

export async function requireAuth(req, res, next) {
  const token = readToken(req);
  if (!token) throw new HttpError(401, 'Authentication required');

  const { userId } = verifyToken(token);
  // Loaded on every request so role changes and deletions apply immediately.
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { employee: { include: { department: true, manager: { select: { id: true, fullName: true } } } } }
  });
  if (!user) throw new HttpError(401, 'Invalid session');

  req.user = user;
  next();
}
