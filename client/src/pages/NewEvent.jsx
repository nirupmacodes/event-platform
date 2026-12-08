import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import EventDetailsForm from '../components/EventDetailsForm.jsx';
import SetupSteps from '../components/SetupSteps.jsx';

export default function NewEvent() {
  const navigate = useNavigate();
  const { organization } = useAuth();

  const initialValues = {
    name: '', description: '', category: '', date: '', startTime: '', endTime: '',
    mode: 'offline', venue: '', bannerUrl: '', logoUrl: '',
    organizerName: organization.name,
    contactEmail: organization.email,
    contactPhone: organization.phone,
  };

  async function create(values) {
    const { event } = await api.post('/events', values);
    navigate(`/events/${event._id}/tickets?setup=1`);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Create a new event</h1>
      <SetupSteps current="details" />
      <EventDetailsForm initialValues={initialValues} submitLabel="Save and continue" onSubmit={create} />
    </div>
  );
}
