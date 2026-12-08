// Small building blocks reused on every screen.

import { Link } from 'react-router-dom';

const BUTTON_STYLES = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
  secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
  danger: 'border border-red-200 bg-white text-red-600 hover:bg-red-50',
};

const buttonClass = (variant, className) =>
  `inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_STYLES[variant]} ${className}`;

export function Button({ variant = 'primary', className = '', loading, children, ...props }) {
  return (
    <button type="button" {...props} disabled={loading || props.disabled} className={buttonClass(variant, className)}>
      {loading ? 'Please wait…' : children}
    </button>
  );
}

export function ButtonLink({ variant = 'primary', className = '', ...props }) {
  return <Link {...props} className={buttonClass(variant, className)} />;
}

/** Label, input and error message. */
export function Field({ label, error, hint, required, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export function Card({ title, actions, children, className = '' }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-4 sm:p-5 ${className}`}>
      {(title || actions) && (
        <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{title}</h2>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

export function Alert({ type = 'error', children }) {
  if (!children) return null;
  const style = type === 'error' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700';
  return (
    <div role="alert" className={`rounded-lg px-4 py-3 text-sm ${style}`}>
      {children}
    </div>
  );
}

export function Spinner() {
  return (
    <div className="flex justify-center p-10" role="status" aria-label="Loading">
      <div className="size-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center">
      <p className="font-medium text-slate-700">{title}</p>
      {children && <div className="mt-2 text-sm text-slate-500">{children}</div>}
    </div>
  );
}

/** Shows a spinner or an error until useFetch has data. */
export function Loader({ state, children }) {
  if (state.loading) return <Spinner />;
  if (state.error) {
    return (
      <div className="space-y-3 p-4">
        <Alert>{state.error.message}</Alert>
        <Button variant="secondary" onClick={state.reload}>Try again</Button>
      </div>
    );
  }
  return children(state.data);
}

export function StatCard({ label, value }) {
  return (
    <Card>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
    </Card>
  );
}

const BADGES = {
  draft: 'bg-slate-100 text-slate-600',
  published: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
  closed: 'bg-amber-100 text-amber-700',
};

export function StatusBadge({ event }) {
  const status = event.status === 'published' && event.registrationsClosed ? 'closed' : event.status;
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${BADGES[status]}`}>
      {status === 'closed' ? 'Registrations closed' : status}
    </span>
  );
}

/** Up, down and remove buttons for reorderable lists. */
export function ListControls({ index, count, onMove, onRemove }) {
  const style = 'rounded border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50 disabled:opacity-30';
  return (
    <div className="flex gap-1">
      {onMove && (
        <>
          <button type="button" className={style} disabled={index === 0} onClick={() => onMove(index - 1)} aria-label="Move up">↑</button>
          <button type="button" className={style} disabled={index === count - 1} onClick={() => onMove(index + 1)} aria-label="Move down">↓</button>
        </>
      )}
      {onRemove && (
        <button type="button" className={`${style} text-red-600`} onClick={onRemove}>Remove</button>
      )}
    </div>
  );
}
