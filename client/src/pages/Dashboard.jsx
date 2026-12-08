import { Link } from 'react-router-dom';
import { ButtonLink, Card, EmptyState, Loader, StatCard, StatusBadge } from '../components/ui.jsx';
import { formatDate, formatDateTime } from '../format.js';
import { useFetch } from '../hooks.js';

export function EventRows({ events, empty }) {
  if (events.length === 0) return <EmptyState title={empty} />;
  return (
    <ul className="divide-y divide-slate-100">
      {events.map((event) => (
        <li key={event._id}>
          <Link to={`/events/${event._id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-slate-50">
            <span className="min-w-0">
              <span className="block truncate font-medium">{event.name}</span>
              <span className="text-sm text-slate-500">
                {formatDate(event.date)} · {event.maxRegistrations - event.seatsLeft} registered
              </span>
            </span>
            <StatusBadge event={event} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Dashboard() {
  const state = useFetch('/dashboard');

  return (
    <Loader state={state}>
      {({ totals, upcomingEvents, pastEvents, recentRegistrations }) => (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <ButtonLink to="/events/new">Create a new event</ButtonLink>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Total events" value={totals.events} />
            <StatCard label="Active events" value={totals.activeEvents} />
            <StatCard label="Total registrations" value={totals.registrations} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Upcoming events">
              <EventRows events={upcomingEvents} empty="No upcoming events" />
            </Card>
            <Card title="Past events">
              <EventRows events={pastEvents} empty="No past events yet" />
            </Card>
          </div>

          <Card title="Recent registrations">
            {recentRegistrations.length === 0 ? (
              <EmptyState title="No registrations yet">Publish an event and share its link.</EmptyState>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentRegistrations.map((r) => (
                  <li key={r._id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                    <span className="min-w-0 break-words">
                      <span className="font-medium">{r.name}</span>{' '}
                      <span className="text-slate-500">({r.email})</span> for {r.event?.name} · {r.ticketName}
                    </span>
                    <span className="text-slate-500">{formatDateTime(r.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </Loader>
  );
}
