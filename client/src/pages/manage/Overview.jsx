import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Alert, Button, Card, EmptyState, Loader, StatCard } from '../../components/ui.jsx';
import { formatDate } from '../../format.js';
import { useFetch } from '../../hooks.js';

function PublicLink({ event }) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}/event/${event.slug}`;

  if (event.status === 'draft') {
    return <Alert type="success">Ready when you are: press Publish to get a public link.</Alert>;
  }
  return (
    <Card title="Public link">
      <div className="flex flex-wrap items-center gap-3">
        <a href={url} target="_blank" rel="noreferrer" className="min-w-0 break-all text-indigo-600 underline">{url}</a>
        <Button variant="secondary" onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true))}>
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
    </Card>
  );
}

// A simple bar chart drawn with divs
function RegistrationsChart({ days }) {
  const highest = Math.max(...days.map((day) => day.count));
  return (
    <div className="flex h-48 items-end gap-2 overflow-x-auto">
      {days.map((day) => (
        <div key={day.date} className="flex h-full min-w-14 flex-1 flex-col items-center justify-end gap-1">
          <span className="text-xs font-medium">{day.count}</span>
          <div className="w-full max-w-12 rounded-t bg-indigo-500" style={{ height: `${(day.count / highest) * 75}%` }} />
          <span className="text-xs whitespace-nowrap text-slate-500">{formatDate(day.date).slice(0, -5)}</span>
        </div>
      ))}
    </div>
  );
}

export default function Overview() {
  const { event } = useOutletContext();
  const state = useFetch(`/events/${event._id}/stats`);

  return (
    <div className="space-y-4">
      <PublicLink event={event} />
      <Loader state={state}>
        {(stats) => (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label="Total registrations" value={stats.total} />
              <StatCard label="Seats remaining" value={stats.seatsLeft} />
              <StatCard label="Event limit" value={event.maxRegistrations} />
            </div>
            <Card title="Registrations by ticket category">
              <ul className="space-y-3">
                {stats.tickets.map((ticket) => (
                  <li key={ticket.id}>
                    <div className="mb-1 flex flex-wrap justify-between gap-2 text-sm">
                      <span className="font-medium">{ticket.name}</span>
                      <span className="text-slate-500">
                        {ticket.registered} registered · {ticket.remaining} of {ticket.quantity} left
                      </span>
                    </div>
                    <div className="h-2 rounded bg-slate-100">
                      <div className="h-2 rounded bg-indigo-500" style={{ width: `${ticket.quantity ? (ticket.registered / ticket.quantity) * 100 : 0}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Registrations over time">
              {stats.perDay.length ? <RegistrationsChart days={stats.perDay} /> : <EmptyState title="No registrations yet" />}
            </Card>
          </>
        )}
      </Loader>
    </div>
  );
}
