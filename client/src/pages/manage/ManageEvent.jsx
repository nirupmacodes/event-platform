// Header, actions and tabs around everything for one event.

import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import SetupSteps from '../../components/SetupSteps.jsx';
import { Alert, Button, ButtonLink, Loader, StatusBadge } from '../../components/ui.jsx';
import { formatDate } from '../../format.js';
import { useFetch } from '../../hooks.js';

const TABS = [
  ['', 'Overview'],
  ['details', 'Details'],
  ['tickets', 'Tickets'],
  ['page', 'Landing page'],
  ['form', 'Form'],
  ['participants', 'Participants'],
];

export default function ManageEvent() {
  const { eventId } = useParams();
  const state = useFetch(`/events/${eventId}`);

  return (
    <Loader state={state}>
      {({ event }) => <EventScreen event={event} setEvent={(next) => state.setData({ event: next })} />}
    </Loader>
  );
}

function EventScreen({ event, setEvent }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const base = `/events/${event._id}`;
  // The step indicator is only for a new event that is not published yet
  const inSetup = params.has('setup') && event.status === 'draft';
  const currentTab = pathname.slice(base.length + 1) || 'overview';

  async function run(task, question) {
    if (question && !window.confirm(question)) return;
    setBusy(true);
    setError('');
    try {
      await task();
    } catch (taskError) {
      setError(taskError.message);
    } finally {
      setBusy(false);
    }
  }

  const changeStatus = (action, question) =>
    run(async () => setEvent((await api.post(`${base}/status`, { action })).event), question);

  const remove = () =>
    run(async () => {
      await api.delete(base);
      navigate('/events');
    }, 'Delete this event and all its registrations? This cannot be undone.');

  const published = event.status === 'published';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold break-words">{event.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            {formatDate(event.date)} <StatusBadge event={event} />
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink variant="secondary" to={`${base}/preview`} target="_blank">Preview</ButtonLink>
          {published ? (
            <>
              <Button variant="secondary" disabled={busy} onClick={() => changeStatus(event.registrationsClosed ? 'reopen' : 'close')}>
                {event.registrationsClosed ? 'Reopen registrations' : 'Close registrations'}
              </Button>
              <Button variant="secondary" disabled={busy} onClick={() => changeStatus('unpublish')}>Unpublish</Button>
            </>
          ) : (
            <Button disabled={busy} onClick={() => changeStatus('publish')}>Publish</Button>
          )}
          {event.status !== 'cancelled' && (
            <Button variant="danger" disabled={busy} onClick={() => changeStatus('cancel', 'Cancel this event? The public page will say it is cancelled.')}>
              Cancel event
            </Button>
          )}
          <Button variant="danger" disabled={busy} onClick={remove}>Delete</Button>
        </div>
      </div>
      <Alert>{error}</Alert>

      {inSetup ? (
        <SetupSteps current={currentTab} />
      ) : (
        <nav className="flex gap-1 overflow-x-auto border-b border-slate-200">
          {TABS.map(([path, label]) => (
            <NavLink
              key={label}
              to={path ? `${base}/${path}` : base}
              end
              className={({ isActive }) =>
                `border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap ${
                  isActive ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-600'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      )}

      {/* key: start each tab fresh when moving between them */}
      <Outlet key={currentTab} context={{ event, setEvent }} />
    </div>
  );
}
