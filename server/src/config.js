import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

// The .env file lives in the project root
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

const env = process.env;
const isProduction = env.NODE_ENV === 'production';

if (isProduction && (!env.JWT_SECRET || !env.MONGODB_URI)) {
  throw new Error('JWT_SECRET and MONGODB_URI must be set in production');
}

export const config = {
  isProduction,
  isTest: env.NODE_ENV === 'test',
  port: Number(env.PORT) || 5000,
  mongoUri: env.MONGODB_URI || 'mongodb://127.0.0.1:27017/event-platform',
  jwtSecret: env.JWT_SECRET || 'local-development-only-secret',
  // Render sets RENDER_EXTERNAL_URL automatically
  appUrl: env.APP_URL || env.RENDER_EXTERNAL_URL || 'http://localhost:5173',
  smtp: {
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT) || 2525,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.MAIL_FROM || 'Event Platform <no-reply@example.com>',
  },
  useCloudinary: Boolean(env.CLOUDINARY_URL),
  uploadDir: fileURLToPath(new URL('../uploads', import.meta.url)),
  clientDir: fileURLToPath(new URL('../../client/dist', import.meta.url)),
};
