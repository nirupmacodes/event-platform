// Organizer routes for events. Everything here requires login, and every event
// is looked up by id AND organization, so one organization can never reach
// another's data.

import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../middleware/auth.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import {
  defaultEventSettings, parseDetails, parseFormFields, parsePage, parseTickets,
} from '../utils/eventInput.js';
import { HttpError } from '../utils/input.js';
import { participantsRouter } from './participants.js';

export const eventsRouter = Router();
eventsRouter.use(requireAuth);

// Runs for every route that has :eventId in it
eventsRouter.param('eventId', async (req, res, next, id) => {
  const event = mongoose.isValidObjectId(id)
    ? await Event.findOne({ _id: id, organization: req.organization._id })
    : null;
  // 404 rather than 403, so we do not reveal that someone else's event exists
  if (!event) throw new HttpError(404, 'Event not found');
  req.event = event;
  next();
});

const slugify = (name) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'event';

// techfest-2027, then techfest-2027-2, techfest-2027-3 ...
async function uniqueSlug(name) {
  const base = slugify(name);
  let slug = base;
  for (let n = 2; await Event.exists({ slug }); n += 1) slug = `${base}-${n}`;
  return slug;
}

eventsRouter.get('/', async (req, res) => {
  const events = await Event.find({ organization: req.organization._id })
    .select('name slug date startTime endsAt status registrationsClosed maxRegistrations seatsLeft bannerUrl')
    .sort({ endsAt: -1 });
  res.json({ events });
});

eventsRouter.post('/', async (req, res) => {
  const details = parseDetails(req.body);
  const event = await Event.create({
    ...details,
    ...defaultEventSettings(details),
    organization: req.organization._id,
    slug: await uniqueSlug(details.name), // never changes, so shared links keep working
  });
  res.status(201).json({ event });
});

eventsRouter.get('/:eventId', (req, res) => {
  res.json({ event: req.event });
});

async function save(req, res, changes) {
  req.event.set(changes);
  await req.event.save();
  res.json({ event: req.event });
}

eventsRouter.put('/:eventId', (req, res) => save(req, res, parseDetails(req.body)));

eventsRouter.put('/:eventId/page', (req, res) => save(req, res, { page: parsePage(req.body) }));

eventsRouter.put('/:eventId/form', (req, res) =>
  save(req, res, { formFields: parseFormFields(req.body) }),
);

eventsRouter.put('/:eventId/tickets', async (req, res) => {
  const changes = parseTickets(req.body, req.event);
  // Only save if nobody registered since we read the event, otherwise we would
  // overwrite the seat counts with old numbers
  const event = await Event.findOneAndUpdate(
    { _id: req.event._id, seatsLeft: req.event.seatsLeft },
    changes,
    { returnDocument: 'after', runValidators: true },
  );
  if (!event) throw new HttpError(409, 'Someone just registered. Please save again.');
  res.json({ event });
});

const STATUS_ACTIONS = {
  publish: { status: 'published' },
  unpublish: { status: 'draft' },
  cancel: { status: 'cancelled' },
  close: { registrationsClosed: true },
  reopen: { registrationsClosed: false },
};

eventsRouter.post('/:eventId/status', (req, res) => {
  const action = req.body?.action;
  if (!Object.hasOwn(STATUS_ACTIONS, action)) throw new HttpError(400, 'Unknown action');
  return save(req, res, STATUS_ACTIONS[action]);
});

eventsRouter.delete('/:eventId', async (req, res) => {
  await Registration.deleteMany({ event: req.event._id });
  await req.event.deleteOne();
  res.status(204).end();
});

eventsRouter.use('/:eventId', participantsRouter);
