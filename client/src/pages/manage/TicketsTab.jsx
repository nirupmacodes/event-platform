import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Alert, Button, Card, Field, ListControls } from '../../components/ui.jsx';
import { fromLocalInput, randomId, toLocalInput } from '../../format.js';
import { useSaveEvent } from './useSaveEvent.js';

export default function TicketsTab() {
  const { event } = useOutletContext();
  const { save, busy, error, errors, saved, saveLabel } = useSaveEvent('tickets', '/tickets');
  const [maxRegistrations, setMax] = useState(event.maxRegistrations);
  const [start, setStart] = useState(toLocalInput(event.registrationStart));
  const [end, setEnd] = useState(toLocalInput(event.registrationEnd));
  // rowId only helps React tell the rows apart
  const withRowIds = (tickets) => tickets.map((ticket) => ({ ...ticket, rowId: ticket._id || randomId() }));
  const [tickets, setTickets] = useState(() => withRowIds(event.tickets));

  const update = (index, key, value) =>
    setTickets(tickets.map((ticket, i) => (i === index ? { ...ticket, [key]: value } : ticket)));

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault();
    const updated = await save({
      maxRegistrations,
      registrationStart: fromLocalInput(start),
      registrationEnd: fromLocalInput(end),
      tickets,
    });
    if (updated) setTickets(withRowIds(updated.tickets)); // picks up ids of new tickets
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Card title="Limits and dates">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Maximum registrations" required error={errors.maxRegistrations}>
            <input className="input" type="number" min="1" value={maxRegistrations} onChange={(e) => setMax(e.target.value)} />
          </Field>
          <Field label="Registration opens" hint="Empty = as soon as published" error={errors.registrationStart}>
            <input className="input" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label="Registration closes" hint="Empty = when the event ends" error={errors.registrationEnd}>
            <input className="input" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
          </Field>
        </div>
      </Card>

      <Card
        title="Ticket categories"
        actions={
          <Button variant="secondary" onClick={() => setTickets([...tickets, { rowId: randomId(), name: '', description: '', quantity: 50 }])}>
            + Add category
          </Button>
        }
      >
        <div className="space-y-3">
          {tickets.map((ticket, index) => (
            <div key={ticket.rowId} className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[2fr_3fr_1fr_auto] sm:items-start">
              <Field label="Name" error={errors[`tickets.${index}.name`]}>
                <input className="input" placeholder="Student Pass" value={ticket.name} onChange={(e) => update(index, 'name', e.target.value)} />
              </Field>
              <Field label="Description">
                <input className="input" value={ticket.description} onChange={(e) => update(index, 'description', e.target.value)} />
              </Field>
              <Field label="Quantity" error={errors[`tickets.${index}.quantity`]}>
                <input className="input" type="number" min="0" value={ticket.quantity} onChange={(e) => update(index, 'quantity', e.target.value)} />
              </Field>
              <div className="sm:pt-7">
                <ListControls onRemove={() => setTickets(tickets.filter((_, i) => i !== index))} />
              </div>
            </div>
          ))}
          {errors.tickets && <Alert>{errors.tickets}</Alert>}
        </div>
      </Card>

      <Alert>{error}</Alert>
      <Alert type="success">{saved && 'Saved'}</Alert>
      <Button type="submit" loading={busy}>{saveLabel}</Button>
    </form>
  );
}
