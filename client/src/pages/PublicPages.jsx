import { Link, useParams } from 'react-router-dom';
import { getRegistrationState } from '@shared/registrationState.js';
import LandingPage from '../components/LandingPage.jsx';
import { Card, Loader } from '../components/ui.jsx';
import { formatDate } from '../format.js';
import { useFetch } from '../hooks.js';

export function PublicEvent() {
  const { slug } = useParams();
  const state = useFetch(`/public/events/${slug}`);

  return (
    <Loader state={state}>
      {({ event, registration }) => <LandingPage event={event} registration={registration} />}
    </Loader>
  );
}

/** The organizer's saved page, exactly as visitors will see it. */
export function Preview() {
  const { eventId } = useParams();
  const state = useFetch(`/events/${eventId}`);

  return (
    <Loader state={state}>
      {({ event }) => (
        <>
          <p className="bg-slate-900 p-2 text-center text-sm text-white">
            Preview mode. <Link className="underline" to={`/events/${eventId}`}>Back to event</Link>
          </p>
          <LandingPage event={event} registration={getRegistrationState({ ...event, status: 'published' })} preview />
        </>
      )}
    </Loader>
  );
}

export function Confirmation() {
  const { registrationId } = useParams();
  const state = useFetch(`/public/registrations/${registrationId}`);

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <Loader state={state}>
        {({ registration: { event, ...registration } }) => (
          <Card className="text-center">
            <p className="text-4xl">✅</p>
            <h1 className="mt-2 text-2xl font-bold">You are registered!</h1>
            <p className="mt-1 text-slate-600">Thanks, {registration.name}. A confirmation email is on its way.</p>
            <p className="mt-4 text-xs text-slate-500 uppercase">Registration ID</p>
            <p className="font-mono text-xl font-bold">{registration.registrationId}</p>
            <div className="mt-4 space-y-1 border-t pt-4 text-sm">
              <p className="font-semibold">{event.name}</p>
              <p>{registration.ticketName} ticket</p>
              <p>{formatDate(event.date)}, {event.startTime} – {event.endTime} IST</p>
              <p className="break-words">{event.venue}</p>
            </div>
            <Link to={`/event/${event.slug}`} className="mt-4 inline-block text-indigo-600 underline">Back to event page</Link>
          </Card>
        )}
      </Loader>
    </main>
  );
}
