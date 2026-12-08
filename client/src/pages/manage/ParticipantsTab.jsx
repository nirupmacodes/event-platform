import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Button, Card, EmptyState, Field, Loader } from '../../components/ui.jsx';
import { formatDateTime } from '../../format.js';
import { useFetch } from '../../hooks.js';

const NO_FILTERS = { search: '', ticket: '', from: '', to: '' };

function Details({ eventId, registrationId, onClose }) {
  const state = useFetch(`/events/${eventId}/registrations/${registrationId}`);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="max-h-full w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Participant details</h2>
          <Button variant="secondary" onClick={onClose}>Close</Button>
        </div>
        <Loader state={state}>
          {({ registration }) => (
            <dl className="divide-y divide-slate-100 text-sm">
              {[
                { label: 'Registration ID', value: registration.registrationId },
                { label: 'Ticket', value: registration.ticketName },
                { label: 'Registered', value: formatDateTime(registration.createdAt) },
                ...registration.answers,
              ].map(({ label, value }) => (
                <div key={label} className="grid grid-cols-3 gap-2 py-2">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="col-span-2 break-words whitespace-pre-line">
                    {(Array.isArray(value) ? value.join(', ') : value) || '—'}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </Loader>
      </div>
    </div>
  );
}

export default function ParticipantsTab() {
  const { event } = useOutletContext();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [applied, setApplied] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  // Wait until typing pauses before asking the server
  useEffect(() => {
    const timer = setTimeout(() => setApplied(filters), 300);
    return () => clearTimeout(timer);
  }, [filters]);

  const query = new URLSearchParams(Object.entries(applied).filter(([, value]) => value));
  const state = useFetch(`/events/${event._id}/registrations?${query}&page=${page}`);
  const filtered = query.size > 0;

  const set = (key) => (e) => {
    setFilters({ ...filters, [key]: e.target.value });
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Search">
            <input className="input" placeholder="Name, email or phone" value={filters.search} onChange={set('search')} />
          </Field>
          <Field label="Ticket category">
            <select className="input" value={filters.ticket} onChange={set('ticket')}>
              <option value="">All</option>
              {event.tickets.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
            </select>
          </Field>
          <Field label="Registered from">
            <input className="input" type="date" value={filters.from} onChange={set('from')} />
          </Field>
          <Field label="Registered until">
            <input className="input" type="date" value={filters.to} onChange={set('to')} />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {/* A normal link: the browser downloads the file with the login cookie */}
          <a href={`/api/events/${event._id}/registrations.csv?${query}`} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white">
            Export CSV
          </a>
          {filtered && <Button variant="secondary" onClick={() => setFilters(NO_FILTERS)}>Clear filters</Button>}
        </div>
      </Card>

      <Card>
        <Loader state={state}>
          {({ registrations, total, pages }) =>
            total === 0 ? (
              <EmptyState title={filtered ? 'No participants match these filters' : 'No registrations yet'} />
            ) : (
              <>
                <p className="mb-2 text-sm text-slate-500">{total} participant{total === 1 ? '' : 's'}</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b text-slate-500">
                      <tr>{['Name', 'Email', 'Phone', 'Ticket', 'Registered', ''].map((h) => <th key={h} className="p-2 font-medium">{h}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {registrations.map((r) => (
                        <tr key={r._id}>
                          <td className="p-2 font-medium">{r.name}</td>
                          <td className="p-2">{r.email}</td>
                          <td className="p-2">{r.phone || '—'}</td>
                          <td className="p-2">{r.ticketName}</td>
                          <td className="p-2 whitespace-nowrap">{formatDateTime(r.createdAt)}</td>
                          <td className="p-2">
                            <button type="button" className="font-medium text-indigo-600" onClick={() => setSelected(r.registrationId)}>View</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {pages > 1 && (
                  <div className="mt-3 flex items-center justify-center gap-3 text-sm">
                    <Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                    Page {page} of {pages}
                    <Button variant="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
                  </div>
                )}
              </>
            )
          }
        </Loader>
      </Card>

      {selected && <Details eventId={event._id} registrationId={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
