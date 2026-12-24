import 'dotenv/config';
import { z } from 'zod';

const PLACEHOLDER_SECRET = 'change_this_secret';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(5000),
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
    // Comma-separated list of browser origins allowed to call the API.
    CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
    // Where uploaded files are kept, relative to the server folder.
    UPLOADS_DIR: z.string().default('uploads'),
    // Decides what "today" means for attendance, leave and payroll.
    APP_TIMEZONE: z.string().default('Asia/Kathmandu'),
    // Check-ins after this local time (HH:mm) are recorded as LATE.
    LATE_AFTER: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'LATE_AFTER must be HH:mm').default('10:15')
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.JWT_SECRET !== PLACEHOLDER_SECRET, {
    message: 'JWT_SECRET must be changed from the example value in production'
  });

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid server configuration:\n${z.prettifyError(parsed.error)}`);
}

const env = parsed.data;

export const config = {
  isProduction: env.NODE_ENV === 'production',
  port: env.PORT,
  jwtSecret: env.JWT_SECRET,
  clientOrigins: env.CLIENT_ORIGIN.split(',').map((origin) => origin.trim()),
  uploadsDir: env.UPLOADS_DIR,
  timeZone: env.APP_TIMEZONE,
  lateAfter: env.LATE_AFTER,
  sessionHours: 8
};
