// Stats, participant list and CSV export for one event.
// Mounted under /api/events/:eventId, after the ownership check has run.

import { Router } from 'express';
import mongoose from 'mongoose';
import { Registration } from '../models/Registration.js';
import { toCsv } from '../utils/csv.js';
import { escapeRegex, HttpError, text } from '../utils/input.js';

export const participantsRouter = Router({ mergeParams: true });

const PAGE_SIZE = 20;
const istDate = (day, time) => new Date(`${day}T${time}+05:30`);
const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

// Used by both the list and the export, so the CSV matches what is on screen
function buildFilter(eventId, query) {
  const filter = { event: eventId };

  const search = text(query.search, 100);
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }, { phone: pattern }];
  }

  const ticket = text(query.ticket);
  if (mongoose.isValidObjectId(ticket)) filter.ticketId = ticket;

  const from = text(query.from);
  const to = text(query.to);
  if (isDay(from) || isDay(to)) {
    filter.createdAt = {
      ...(isDay(from) && { $gte: istDate(from, '00:00:00') }),
      ...(isDay(to) && { $lte: istDate(to, '23:59:59.999') }),
    };
  }
  return filter;
}

participantsRouter.get('/stats', async (req, res) => {
  const match = { $match: { event: req.event._id } };
  const [perTicket, perDay] = await Promise.all([
    Registration.aggregate([match, { $group: { _id: '$ticketId', count: { $sum: 1 } } }]),
    Registration.aggregate([
      match,
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const counts = new Map(perTicket.map((row) => [String(row._id), row.count]));
  res.json({
    total: perTicket.reduce((sum, row) => sum + row.count, 0),
    seatsLeft: req.event.seatsLeft,
    tickets: req.event.tickets.map((ticket) => ({
      id: ticket._id,
      name: ticket.name,
      quantity: ticket.quantity,
      remaining: ticket.remaining,
      registered: counts.get(String(ticket._id)) ?? 0,
    })),
    perDay: perDay.map((row) => ({ date: row._id, count: row.count })),
  });
});

participantsRouter.get('/registrations', async (req, res) => {
  const filter = buildFilter(req.event._id, req.query);
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);

  const [registrations, total] = await Promise.all([
    Registration.find(filter)
      .select('registrationId name email phone ticketName createdAt')
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    Registration.countDocuments(filter),
  ]);
  res.json({ registrations, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) });
});

participantsRouter.get('/registrations.csv', async (req, res) => {
  const registrations = await Registration.find(buildFilter(req.event._id, req.query))
    .sort({ createdAt: 1 })
    .lean();

  // One column per question: current form fields, plus fields that were removed
  // later but still have answers
  const columns = new Map(req.event.formFields.map((f) => [f.key, f.label]));
  for (const registration of registrations) {
    for (const answer of registration.answers) {
      if (!columns.has(answer.key)) columns.set(answer.key, answer.label);
    }
  }

  const header = ['Registration ID', 'Ticket', 'Registered at (IST)', ...columns.values()];
  const rows = registrations.map((registration) => {
    const values = new Map(registration.answers.map((a) => [a.key, a.value]));
    return [
      registration.registrationId,
      registration.ticketName,
      registration.createdAt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      ...[...columns.keys()].map((key) => values.get(key)),
    ];
  });

  res.attachment(`${req.event.slug}-participants.csv`);
  res.type('text/csv; charset=utf-8');
  // The ﻿ mark tells Excel the file is UTF-8
  res.send(`﻿${toCsv([header, ...rows])}`);
});

participantsRouter.get('/registrations/:registrationId', async (req, res) => {
  const registration = await Registration.findOne({
    event: req.event._id,
    registrationId: req.params.registrationId,
  });
  if (!registration) throw new HttpError(404, 'Registration not found');
  res.json({ registration });
});
