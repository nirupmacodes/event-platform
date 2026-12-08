import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { Organization } from '../models/Organization.js';
import { HttpError } from '../utils/input.js';

const COOKIE = 'session';
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true, // JavaScript in the page cannot read it
  sameSite: 'lax', // not sent with cross-site POST requests
  secure: config.isProduction, // HTTPS only when deployed
};

export function startSession(res, organization) {
  const token = jwt.sign({ orgId: organization.id }, config.jwtSecret, { expiresIn: '7d' });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SEVEN_DAYS });
}

export function endSession(res) {
  res.clearCookie(COOKIE, cookieOptions);
}

export async function requireAuth(req, res, next) {
  let payload;
  try {
    payload = jwt.verify(req.cookies[COOKIE], config.jwtSecret);
  } catch {
    throw new HttpError(401, 'Please log in to continue');
  }

  req.organization = await Organization.findById(payload.orgId);
  if (!req.organization) throw new HttpError(401, 'Please log in to continue');
  next();
}
