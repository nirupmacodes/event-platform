import { useOutletContext } from 'react-router-dom';
import { api } from '../../api.js';
import EventDetailsForm from '../../components/EventDetailsForm.jsx';

export default function DetailsTab() {
  const { event, setEvent } = useOutletContext();

  return (
    <EventDetailsForm
      initialValues={event}
      submitLabel="Save changes"
      onSubmit={async (values) => setEvent((await api.put(`/events/${event._id}`, values)).event)}
    />
  );
}
