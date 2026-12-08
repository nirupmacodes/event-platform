import { Route, Routes } from 'react-router-dom';
import Layout, { RequireAuth } from './components/Layout.jsx';
import { ButtonLink } from './components/ui.jsx';
import { Login, Signup } from './pages/AuthPages.jsx';
import Dashboard from './pages/Dashboard.jsx';
import EventList from './pages/EventList.jsx';
import DetailsTab from './pages/manage/DetailsTab.jsx';
import FormBuilderTab from './pages/manage/FormBuilderTab.jsx';
import ManageEvent from './pages/manage/ManageEvent.jsx';
import Overview from './pages/manage/Overview.jsx';
import PageBuilderTab from './pages/manage/PageBuilderTab.jsx';
import ParticipantsTab from './pages/manage/ParticipantsTab.jsx';
import TicketsTab from './pages/manage/TicketsTab.jsx';
import NewEvent from './pages/NewEvent.jsx';
import { Confirmation, Preview, PublicEvent } from './pages/PublicPages.jsx';

function NotFound() {
  return (
    <main className="p-10 text-center">
      <h1 className="mb-4 text-2xl font-bold">Page not found</h1>
      <ButtonLink to="/">Go home</ButtonLink>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Open to everyone */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/event/:slug" element={<PublicEvent />} />
      <Route path="/confirmation/:registrationId" element={<Confirmation />} />

      {/* Logged-in organizations only */}
      <Route element={<RequireAuth />}>
        <Route path="/events/:eventId/preview" element={<Preview />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/events" element={<EventList />} />
          <Route path="/events/new" element={<NewEvent />} />
          <Route path="/events/:eventId" element={<ManageEvent />}>
            <Route index element={<Overview />} />
            <Route path="details" element={<DetailsTab />} />
            <Route path="tickets" element={<TicketsTab />} />
            <Route path="page" element={<PageBuilderTab />} />
            <Route path="form" element={<FormBuilderTab />} />
            <Route path="participants" element={<ParticipantsTab />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
