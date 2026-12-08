import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { isEmail, isPhone } from '@shared/validate.js';
import { useAuth } from '../auth.jsx';
import { Alert, Button, Card, Field } from '../components/ui.jsx';

function AuthShell({ title, children }) {
  const { organization } = useAuth();
  const location = useLocation();
  // Once logged in, go to the page the visitor originally wanted
  if (organization) return <Navigate to={location.state?.from || '/'} replace />;

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="mb-6 text-center text-2xl font-bold">{title}</h1>
      <Card>{children}</Card>
    </main>
  );
}

// Shared submit logic: client checks, then server call, then show its errors
function useSubmit(validate, send) {
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.target);
    const found = validate(Object.fromEntries(form));
    setErrors(found);
    setMessage('');
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await send(form);
    } catch (error) {
      setErrors(error.errors);
      setMessage(error.message);
      setBusy(false);
    }
  }
  return { errors, message, busy, onSubmit };
}

export function Login() {
  const { login } = useAuth();
  const { errors, message, busy, onSubmit } = useSubmit(
    ({ email, password }) => ({
      ...(!isEmail(email) && { email: 'Enter a valid email address' }),
      ...(!password && { password: 'Enter your password' }),
    }),
    (form) => login(Object.fromEntries(form)),
  );

  return (
    <AuthShell title="Organization log in">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Alert>{message}</Alert>
        <Field label="Email" error={errors.email}>
          <input className="input" name="email" type="email" autoComplete="email" />
        </Field>
        <Field label="Password" error={errors.password}>
          <input className="input" name="password" type="password" autoComplete="current-password" />
        </Field>
        <Button type="submit" className="w-full" loading={busy}>Log in</Button>
        <p className="text-center text-sm text-slate-600">
          New here? <Link to="/signup" className="font-medium text-indigo-600">Create an account</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function Signup() {
  const { signup } = useAuth();
  const { errors, message, busy, onSubmit } = useSubmit(
    ({ name, email, phone, password, logo }) => ({
      ...(!name.trim() && { name: 'Organization name is required' }),
      ...(!isEmail(email) && { email: 'Enter a valid email address' }),
      ...(!isPhone(phone) && { phone: 'Enter a valid phone number' }),
      ...(password.length < 8 && { password: 'Use at least 8 characters' }),
      ...(logo.size > 2 * 1024 * 1024 && { logo: 'Image must be 2 MB or smaller' }),
    }),
    signup, // sent as multipart form data because of the logo file
  );

  return (
    <AuthShell title="Register your organization">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Alert>{message}</Alert>
        <Field label="Organization name" required error={errors.name}>
          <input className="input" name="name" autoComplete="organization" />
        </Field>
        <Field label="Email" required error={errors.email}>
          <input className="input" name="email" type="email" autoComplete="email" />
        </Field>
        <Field label="Phone" required error={errors.phone}>
          <input className="input" name="phone" type="tel" autoComplete="tel" />
        </Field>
        <Field label="Password" required error={errors.password} hint="At least 8 characters">
          <input className="input" name="password" type="password" autoComplete="new-password" />
        </Field>
        <Field label="Logo" error={errors.logo} hint="Optional, up to 2 MB">
          <input className="text-sm" name="logo" type="file" accept="image/png,image/jpeg,image/gif,image/webp" />
        </Field>
        <Field label="Description">
          <textarea className="input" name="description" rows="3" />
        </Field>
        <Button type="submit" className="w-full" loading={busy}>Create account</Button>
        <p className="text-center text-sm text-slate-600">
          Already registered? <Link to="/login" className="font-medium text-indigo-600">Log in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
