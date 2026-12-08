import crypto from 'node:crypto';
import { getRegistrationState } from '../../../shared/registrationState.js';
import { validateAnswers } from '../../../shared/validate.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { HttpError, text, throwIfErrors } from '../utils/input.js';

/**
 * Takes one seat from the event and from the ticket category.
 *
 * Checking "is there a seat?" and then saving separately would let two people
 * both get the last seat. Here the check is the filter of the update itself, and
 * MongoDB applies an update to one document atomically, so only one can win.
 */
function claimSeat(eventId, ticketId) {
  return Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'published',
      registrationsClosed: false,
      seatsLeft: { $gt: 0 },
      tickets: { $elemMatch: { _id: ticketId, remaining: { $gt: 0 } } },
    },
    // "tickets.$" is the ticket matched by $elemMatch above
    { $inc: { seatsLeft: -1, 'tickets.$.remaining': -1 } },
    { returnDocument: 'after' },
  );
}

function releaseSeat(eventId, ticketId) {
  return Event.updateOne(
    { _id: eventId, 'tickets._id': ticketId },
    { $inc: { seatsLeft: 1, 'tickets.$.remaining': 1 } },
  );
}

export async function registerParticipant(event, body = {}) {
  const state = getRegistrationState(event);
  if (!state.open) throw new HttpError(409, state.message);

  const ticket = event.tickets.find((t) => String(t._id) === text(body.ticketId));
  const { errors, answers } = validateAnswers(event.formFields, body.answers);
  if (!ticket) errors.ticketId = 'Choose a ticket category';
  throwIfErrors(errors);

  const answer = (key) => answers.find((a) => a.key === key)?.value ?? '';
  const email = answer('email').toLowerCase();
  const alreadyRegistered = new HttpError(409, 'This email is already registered for this event', {
    email: 'This email is already registered',
  });
  if (await Registration.exists({ event: event._id, email })) throw alreadyRegistered;

  if (!(await claimSeat(event._id, ticket._id))) {
    throw new HttpError(409, `Sorry, no ${ticket.name} seats are left`);
  }

  try {
    return await Registration.create({
      registrationId: `REG-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
      event: event._id,
      organization: event.organization,
      ticketId: ticket._id,
      ticketName: ticket.name,
      name: answer('name'),
      email,
      phone: answer('phone'),
      answers,
    });
  } catch (error) {
    // Give the seat back if saving failed
    await releaseSeat(event._id, ticket._id);
    // 11000 = unique index violation: the same email submitted twice at once
    if (error.code === 11000) throw alreadyRegistered;
    throw error;
  }
}
