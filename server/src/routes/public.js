// Routes for visitors. No login needed, so only send what the page shows.

import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { getRegistrationState } from '../../../shared/registrationState.js';
import { config } from '../config.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { registerParticipant } from '../services/registerParticipant.js';
import { sendConfirmationEmail } from '../utils/email.js';
import { HttpError } from '../utils/input.js';

export const publicRouter = Router();

const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  skip: () => config.isTest,
  message: { message: 'Too many registrations from this network. Try again later.' },
});

// Drafts are invisible. Cancelled events stay reachable to show the notice.
async function findPublicEvent(slug) {
  const event = await Event.findOne({ slug, status: { $in: ['published', 'cancelled'] } })
    .populate('organization', 'name logoUrl');
  if (!event) throw new HttpError(404, 'This event does not exist or is not published');
  return event;
}

publicRouter.get('/events/:slug', async (req, res) => {
  const found = await findPublicEvent(req.params.slug);
  const { organization, ...event } = found.toObject();
  res.json({
    event: { ...event, organization: { name: organization.name, logoUrl: organization.logoUrl } },
    registration: getRegistrationState(found),
  });
});

publicRouter.post('/events/:slug/register', limiter, async (req, res) => {
  const event = await findPublicEvent(req.params.slug);
  event.depopulate('organization');
  const registration = await registerParticipant(event, req.body);

  // Not awaited: a slow or broken mail server must not fail the registration
  sendConfirmationEmail(registration, event).catch((error) =>
    console.error('Confirmation email failed:', error.message),
  );
  res.status(201).json({ registrationId: registration.registrationId });
});

publicRouter.get('/registrations/:registrationId', async (req, res) => {
  const registration = await Registration.findOne({ registrationId: req.params.registrationId })
    .populate('event', 'name slug date startTime endTime mode venue');
  if (!registration) throw new HttpError(404, 'Registration not found');

  const { registrationId, name, ticketName, event } = registration;
  res.json({ registration: { registrationId, name, ticketName, event } });
});
