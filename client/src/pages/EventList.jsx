import { ButtonLink, Card, EmptyState, Loader } from '../components/ui.jsx';
import { useFetch } from '../hooks.js';
import { EventRows } from './Dashboard.jsx';

export default function EventList() {
  const state = useFetch('/events');

  return (
    <Loader state={state}>
      {({ events }) => (
        <Card title="All events">
          {events.length === 0 ? (
            <EmptyState title="You have not created any events">
              <ButtonLink to="/events/new">Create your first event</ButtonLink>
            </EmptyState>
          ) : (
            <EventRows events={events} />
          )}
        </Card>
      )}
    </Loader>
  );
}
