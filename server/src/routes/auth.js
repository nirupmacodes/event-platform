import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { isEmail, isPhone } from '../../../shared/validate.js';
import { config } from '../config.js';
import { endSession, requireAuth, startSession } from '../middleware/auth.js';
import { imageUpload, saveImage } from '../middleware/upload.js';
import { Organization } from '../models/Organization.js';
import { HttpError, text, throwIfErrors } from '../utils/input.js';

export const authRouter = Router();

// Slows down password guessing
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skip: () => config.isTest,
  message: { message: 'Too many attempts. Try again in a few minutes.' },
});

authRouter.post('/signup', limiter, imageUpload.single('logo'), async (req, res) => {
  const body = req.body ?? {};
  const data = {
    name: text(body.name, 100),
    email: text(body.email).toLowerCase(),
    phone: text(body.phone, 20),
    description: text(body.description, 1000),
  };
  const password = typeof body.password === 'string' ? body.password : '';

  const errors = {};
  if (!data.name) errors.name = 'Organization name is required';
  if (!isEmail(data.email)) errors.email = 'Enter a valid email address';
  if (!isPhone(data.phone)) errors.phone = 'Enter a valid phone number';
  // bcrypt ignores everything after 72 bytes
  if (password.length < 8 || password.length > 72) errors.password = 'Use 8 to 72 characters';
  throwIfErrors(errors);

  if (await Organization.exists({ email: data.email })) {
    throw new HttpError(409, 'An account with this email already exists', {
      email: 'This email is already registered',
    });
  }

  const organization = await Organization.create({
    ...data,
    passwordHash: await bcrypt.hash(password, 10),
    logoUrl: req.file ? await saveImage(req.file) : '',
  });
  startSession(res, organization);
  res.status(201).json({ organization: organization.toProfile() });
});

authRouter.post('/login', limiter, async (req, res) => {
  const email = text(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  const organization = await Organization.findOne({ email }).select('+passwordHash');
  const matches = organization && (await bcrypt.compare(password, organization.passwordHash));
  // Same message for both cases, so nobody can discover which emails exist
  if (!matches) throw new HttpError(401, 'Wrong email or password');

  startSession(res, organization);
  res.json({ organization: organization.toProfile() });
});

authRouter.post('/logout', (req, res) => {
  endSession(res);
  res.status(204).end();
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ organization: req.organization.toProfile() });
});
