// Renders whatever fields the organizer configured, validates them with the
// same rules as the server, and submits.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { validateAnswers } from '@shared/validate.js';
import { api } from '../api.js';
import { Alert, Field } from './ui.jsx';

const INPUT_TYPES = { short_text: 'text', email: 'email', phone: 'tel', number: 'number', date: 'date' };

function Question({ field, value, onChange }) {
  if (field.type === 'long_text') {
    return <textarea className="input" rows="3" value={value || ''} onChange={(e) => onChange(e.target.value)} />;
  }
  if (field.type === 'dropdown') {
    return (
      <select className="input" value={value || ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose…</option>
        {field.options.map((option) => <option key={option}>{option}</option>)}
      </select>
    );
  }
  if (field.type === 'radio' || field.type === 'checkbox') {
    const selected = field.type === 'checkbox' ? value || [] : [value];
    const toggle = (option) => {
      if (field.type === 'radio') return onChange(option);
      onChange(selected.includes(option) ? selected.filter((o) => o !== option) : [...selected, option]);
    };
    return (
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {field.options.map((option) => (
          <label key={option} className="flex items-center gap-2 text-sm">
            <input type={field.type} name={field.key} checked={selected.includes(option)} onChange={() => toggle(option)} />
            {option}
          </label>
        ))}
      </div>
    );
  }
  return <input className="input" type={INPUT_TYPES[field.type]} value={value || ''} onChange={(e) => onChange(e.target.value)} />;
}

export default function RegistrationForm({ event, preview }) {
  const navigate = useNavigate();
  const [answers, setAnswers] = useState({});
  const [ticketId, setTicketId] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault();
    const found = validateAnswers(event.formFields, answers).errors;
    if (!ticketId) found.ticketId = 'Choose a ticket category';
    setErrors(found);
    if (Object.keys(found).length) return setMessage('Please fix the highlighted fields');
    if (preview) return setMessage('This is a preview, so nothing was submitted.');

    setBusy(true);
    setMessage('');
    try {
      const { registrationId } = await api.post(`/public/events/${event.slug}/register`, { ticketId, answers });
      navigate(`/confirmation/${registrationId}`);
    } catch (error) {
      setErrors(error.errors);
      setMessage(error.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 text-slate-900 sm:p-6">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Ticket category *</legend>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
          {event.tickets.map((ticket) => {
            const left = Math.min(ticket.remaining, event.seatsLeft);
            const selected = ticketId === ticket._id;
            return (
              <label
                key={ticket._id || ticket.name}
                className={`block rounded-lg border-2 p-3 ${left > 0 ? 'cursor-pointer' : 'opacity-50'}`}
                style={{ borderColor: selected ? 'var(--primary)' : '#e2e8f0' }}
              >
                <input type="radio" name="ticket" className="sr-only" disabled={left <= 0} checked={selected} onChange={() => setTicketId(ticket._id)} />
                <span className="block font-semibold">{selected && '✓ '}{ticket.name}</span>
                {ticket.description && <span className="block text-xs text-slate-500">{ticket.description}</span>}
                <span className="mt-1 block text-sm">{left > 0 ? `${left} seats left` : 'Sold out'}</span>
              </label>
            );
          })}
        </div>
        {errors.ticketId && <p className="mt-1 text-xs text-red-600">{errors.ticketId}</p>}
      </fieldset>

      {event.formFields.map((field) => {
        const input = (
          <Question field={field} value={answers[field.key]} onChange={(value) => setAnswers((a) => ({ ...a, [field.key]: value }))} />
        );
        // Radio and checkbox groups cannot sit inside a single <label>
        if (field.type === 'radio' || field.type === 'checkbox') {
          return (
            <fieldset key={field.key}>
              <legend className="mb-1 text-sm font-medium">{field.label}{field.required && ' *'}</legend>
              {input}
              {errors[field.key] && <p className="mt-1 text-xs text-red-600">{errors[field.key]}</p>}
            </fieldset>
          );
        }
        return (
          <Field key={field.key} label={field.label} required={field.required} error={errors[field.key]}>
            {input}
          </Field>
        );
      })}

      <Alert>{message}</Alert>
      <button type="submit" disabled={busy} className="w-full rounded-lg px-4 py-3 font-semibold text-white disabled:opacity-50" style={{ background: 'var(--primary)' }}>
        {busy ? 'Registering…' : 'Register'}
      </button>
    </form>
  );
}
