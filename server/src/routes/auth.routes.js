import bcrypt from 'bcrypt';
import { Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../config.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { HttpError } from '../utils/httpError.js';
import { prisma } from '../utils/prisma.js';

const router = Router();

const loginSchema = z.object({
  username: z.string({ error: 'Username is required' }).trim().min(1, 'Username is required'),
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required')
});

const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: config.isProduction };

// Compared against when the username is unknown, so response time does not
// reveal which usernames exist.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', 10);

// Counts failed attempts only, per address and username.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}:${String(req.body?.username).trim()}`,
  message: { error: 'Too many failed sign-in attempts. Try again in 15 minutes.' }
});

function publicUser({ id, username, role, employeeId, employee }) {
  return { id, username, role, employeeId, employee };
}

router.post('/login', loginLimiter, async (req, res) => {
  const { username, password } = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({
    where: { username },
    include: { employee: { include: { department: true, manager: { select: { id: true, fullName: true } } } } }
  });
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !passwordMatches) throw new HttpError(401, 'Invalid username or password');

  const token = jwt.sign({ userId: user.id }, config.jwtSecret, { expiresIn: `${config.sessionHours}h` });
  res.cookie('token', token, { ...cookieOptions, maxAge: config.sessionHours * 60 * 60 * 1000 });
  // The browser uses the httpOnly cookie; the token is for API clients such as Postman.
  res.json({ user: publicUser(user), token });
});

router.post('/logout', (req, res) => {
  res.clearCookie('token', cookieOptions);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export default router;
