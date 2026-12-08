import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';

export const dashboardRouter = Router();

dashboardRouter.get('/', requireAuth, async (req, res) => {
  const organization = req.organization._id;
  const now = new Date();
  const fields = 'name slug date startTime endsAt status maxRegistrations seatsLeft';
  const upcoming = { organization, endsAt: { $gte: now }, status: { $ne: 'cancelled' } };

  const [totalEvents, activeEvents, totalRegistrations, upcomingEvents, pastEvents, recent] =
    await Promise.all([
      Event.countDocuments({ organization }),
      // Active = published and not over yet
      Event.countDocuments({ organization, status: 'published', endsAt: { $gte: now } }),
      Registration.countDocuments({ organization }),
      Event.find(upcoming).select(fields).sort({ endsAt: 1 }).limit(5),
      Event.find({ organization, endsAt: { $lt: now } }).select(fields).sort({ endsAt: -1 }).limit(5),
      Registration.find({ organization })
        .select('name email ticketName createdAt event')
        .populate('event', 'name')
        .sort({ createdAt: -1 })
        .limit(8),
    ]);

  res.json({
    totals: { events: totalEvents, activeEvents, registrations: totalRegistrations },
    upcomingEvents,
    pastEvents,
    recentRegistrations: recent,
  });
});
