import { useState } from 'react';
import { EVENT_CATEGORIES } from '@shared/constants.js';
import { isEmail, isPhone } from '@shared/validate.js';
import ImageUpload from './ImageUpload.jsx';
import { Alert, Button, Card, Field } from './ui.jsx';

const REQUIRED = [
  'name', 'description', 'category', 'date', 'startTime', 'endTime', 'venue',
  'organizerName', 'contactEmail', 'contactPhone',
];

function validate(values) {
  const errors = {};
  for (const key of REQUIRED) {
    if (!values[key]?.trim()) errors[key] = 'This field is required';
  }
  if (values.contactEmail && !isEmail(values.contactEmail)) errors.contactEmail = 'Enter a valid email address';
  if (values.contactPhone && !isPhone(values.contactPhone)) errors.contactPhone = 'Enter a valid phone number';
  if (values.endTime && values.endTime <= values.startTime) errors.endTime = 'Must be after the start time';
  return errors;
}

/** Used both to create an event and to edit one. */
export default function EventDetailsForm({ initialValues, submitLabel, onSubmit }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ busy: false, error: '', saved: false });

  const set = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }));
    setStatus((s) => ({ ...s, saved: false }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) {
      return setStatus({ busy: false, error: 'Please fix the highlighted fields', saved: false });
    }

    setStatus({ busy: true, error: '', saved: false });
    try {
      await onSubmit(values);
      setStatus({ busy: false, error: '', saved: true });
    } catch (error) {
      setErrors(error.errors);
      setStatus({ busy: false, error: error.message, saved: false });
    }
  }

  const input = (key, label, props = {}) => (
    <Field label={label} error={errors[key]} required={REQUIRED.includes(key)}>
      <input className="input" value={values[key]} onChange={(e) => set(key, e.target.value)} {...props} />
    </Field>
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Card title="Basic details">
        <div className="grid gap-4 sm:grid-cols-2">
          {input('name', 'Event name')}
          <Field label="Category" required error={errors.category}>
            <select className="input" value={values.category} onChange={(e) => set('category', e.target.value)}>
              <option value="">Choose…</option>
              {EVENT_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>
          </Field>
          <Field label="Description" required error={errors.description} className="sm:col-span-2">
            <textarea className="input" rows="4" value={values.description} onChange={(e) => set('description', e.target.value)} />
          </Field>
        </div>
      </Card>

      <Card title="Date and place">
        <div className="grid gap-4 sm:grid-cols-3">
          {input('date', 'Date', { type: 'date' })}
          {input('startTime', 'Start time (IST)', { type: 'time' })}
          {input('endTime', 'End time (IST)', { type: 'time' })}
          <Field label="Mode" required error={errors.mode}>
            <select className="input" value={values.mode} onChange={(e) => set('mode', e.target.value)}>
              <option value="offline">Offline</option>
              <option value="online">Online</option>
            </select>
          </Field>
          <div className="sm:col-span-2">
            {input('venue', values.mode === 'online' ? 'Meeting link or platform' : 'Venue / location')}
          </div>
        </div>
      </Card>

      <Card title="Organizer">
        <div className="grid gap-4 sm:grid-cols-3">
          {input('organizerName', 'Organizer name')}
          {input('contactEmail', 'Contact email', { type: 'email' })}
          {input('contactPhone', 'Contact phone', { type: 'tel' })}
        </div>
      </Card>

      <Card title="Media">
        <div className="grid gap-4 sm:grid-cols-2">
          <ImageUpload label="Event banner" value={values.bannerUrl} onChange={(url) => set('bannerUrl', url)} />
          <ImageUpload label="Event logo" value={values.logoUrl} onChange={(url) => set('logoUrl', url)} />
        </div>
      </Card>

      <Alert>{status.error}</Alert>
      <Alert type="success">{status.saved && 'Saved'}</Alert>
      <Button type="submit" loading={status.busy}>{submitLabel}</Button>
    </form>
  );
}
