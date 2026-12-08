// One place that decides whether an event accepts registrations right now.

export function getRegistrationState(event, now = new Date()) {
  const closed = (message) => ({ open: false, message });
  const end = event.registrationEnd || event.endsAt;

  if (event.status === 'cancelled') return closed('This event has been cancelled.');
  if (event.status !== 'published') return closed('This event is not published yet.');
  if (event.registrationsClosed) return closed('The organizer has closed registrations.');
  if (event.registrationStart && now < new Date(event.registrationStart)) {
    return closed('Registrations have not opened yet.');
  }
  if (end && now > new Date(end)) return closed('Registrations have ended.');
  if (event.seatsLeft <= 0 || event.tickets.every((ticket) => ticket.remaining <= 0)) {
    return closed('All seats are taken.');
  }
  return { open: true, message: 'Registrations are open.' };
}
