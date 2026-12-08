import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Button, ButtonLink, Spinner } from './ui.jsx';

/** Pages inside this route need a logged-in organization. */
export function RequireAuth() {
  const { organization } = useAuth();
  const location = useLocation();

  if (organization === undefined) return <Spinner />;
  if (!organization) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return <Outlet />;
}

export default function Layout() {
  const { organization, logout } = useAuth();
  const linkClass = ({ isActive }) =>
    `text-sm font-medium ${isActive ? 'text-indigo-600' : 'text-slate-600 hover:text-slate-900'}`;

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <div className="mr-auto flex min-w-0 items-center gap-2">
            {organization.logoUrl && <img src={organization.logoUrl} alt="" className="size-8 rounded object-cover" />}
            <span className="truncate font-bold">{organization.name}</span>
          </div>
          <NavLink to="/" end className={linkClass}>Dashboard</NavLink>
          <NavLink to="/events" end className={linkClass}>Events</NavLink>
          <ButtonLink to="/events/new">+ New event</ButtonLink>
          <Button variant="secondary" onClick={logout}>Log out</Button>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
