import express from 'express';
import cookieParser from 'cookie-parser';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import { requireAuth } from './middleware/auth.js';
import { imageUpload, saveImage } from './middleware/upload.js';
import { authRouter } from './routes/auth.js';
import { dashboardRouter } from './routes/dashboard.js';
import { eventsRouter } from './routes/events.js';
import { publicRouter } from './routes/public.js';
import { HttpError } from './utils/input.js';

export const app = express();

// Render puts a proxy in front of the app; this lets rate limiting see real IPs
if (config.isProduction) app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  next();
});
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/uploads', express.static(config.uploadDir));

app.use('/api/auth', authRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/events', eventsRouter);
app.use('/api/public', publicRouter);

app.post('/api/uploads', requireAuth, imageUpload.single('image'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose an image to upload');
  res.status(201).json({ url: await saveImage(req.file) });
});

app.use('/api', () => {
  throw new HttpError(404, 'Not found');
});

// In production Express also serves the built React app
if (existsSync(config.clientDir)) {
  app.use(express.static(config.clientDir));
  // Any other address is a React route, such as /event/techfest-2027
  app.get('/{*path}', (req, res) => res.sendFile(path.join(config.clientDir, 'index.html')));
}

// One place turns every error into a JSON response
app.use((error, req, res, next) => {
  if (error.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Image must be 2 MB or smaller' });
  }
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  return res.status(status).json({
    message: status >= 500 ? 'Something went wrong. Please try again.' : error.message,
    errors: error.errors,
  });
});
