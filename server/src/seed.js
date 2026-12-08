// Creates a demo organization with one published event and a few registrations.
// Safe to run again: it only replaces the demo organization's own data.

import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { DEFAULT_FORM_FIELDS, SECTION_TYPES } from '../../shared/constants.js';
import { config } from './config.js';
import { Event } from './models/Event.js';
import { Organization } from './models/Organization.js';
import { Registration } from './models/Registration.js';
import { registerParticipant } from './services/registerParticipant.js';
import { defaultEventSettings, parseDetails } from './utils/eventInput.js';

// Public test credentials, also listed in the README
const DEMO = { email: 'demo@example.com', password: 'Demo@12345' };

const section = (id, type, content) => ({ id, type, title: SECTION_TYPES[type].title, content });

await mongoose.connect(config.mongoUri);

const organization =
  (await Organization.findOne({ email: DEMO.email })) ??
  (await Organization.create({
    name: 'Demo College Tech Club',
    email: DEMO.email,
    phone: '9876543210',
    description: 'We run workshops and an annual tech festival.',
    passwordHash: await bcrypt.hash(DEMO.password, 10),
  }));

await Registration.deleteMany({ organization: organization._id });
await Event.deleteMany({ organization: organization._id });

const details = parseDetails({
  name: 'TechFest 2027',
  description: 'Two tracks of talks, a hackathon and a project showcase for students.',
  category: 'Technology',
  date: '2027-02-20',
  startTime: '09:30',
  endTime: '18:00',
  mode: 'offline',
  venue: 'Main Auditorium, Pune',
  organizerName: organization.name,
  contactEmail: DEMO.email,
  contactPhone: organization.phone,
});

const defaults = defaultEventSettings(details);
let slug = 'techfest-2027';
if (await Event.exists({ slug })) slug = `${slug}-demo`;

const event = await Event.create({
  ...details,
  ...defaults,
  organization: organization._id,
  slug,
  status: 'published',
  maxRegistrations: 200,
  seatsLeft: 200,
  tickets: [
    { name: 'General', quantity: 120, remaining: 120 },
    { name: 'Student Pass', description: 'Bring your college ID', quantity: 100, remaining: 100 },
    { name: 'VIP', description: 'Front row seating', quantity: 20, remaining: 20 },
  ],
  formFields: [
    ...DEFAULT_FORM_FIELDS,
    { key: 'college', label: 'College / University', type: 'short_text' },
    { key: 'year', label: 'Year of study', type: 'dropdown', required: true, options: ['1st', '2nd', '3rd', '4th'] },
    { key: 'interests', label: 'Interested in', type: 'checkbox', options: ['Talks', 'Hackathon', 'Showcase'] },
  ],
  page: {
    ...defaults.page,
    template: 'modern',
    subheading: 'Learn, build and show your work',
    highlights: ['12 speakers', '8-hour hackathon', 'Free entry'],
    sections: [
      section('about', 'about', { text: details.description }),
      section('schedule', 'schedule', {
        items: [
          { time: '09:30', title: 'Opening keynote', description: 'Where student developers go next' },
          { time: '11:00', title: 'Hackathon begins', description: 'Teams of up to four' },
        ],
      }),
      section('speakers', 'speakers', {
        items: [{ name: 'Priya Sharma', role: 'Software Engineer' }, { name: 'Rahul Verma', role: 'Product Designer' }],
      }),
      section('faq', 'faq', {
        items: [{ question: 'Is there a fee?', answer: 'No, registration is free.' }],
      }),
      section('contact', 'contact', { text: 'Questions? Write to us.', email: DEMO.email, phone: organization.phone }),
    ],
  },
});

const names = ['Asha Patil', 'Vikram Singh', 'Neha Gupta', 'Arjun Nair', 'Sara Khan', 'Karan Mehta'];
for (const [index, name] of names.entries()) {
  await registerParticipant(event, {
    ticketId: String(event.tickets[index % 3]._id),
    answers: {
      name,
      email: `participant${index + 1}@example.com`,
      phone: `98765000${10 + index}`,
      college: 'Demo College',
      year: '3rd',
      interests: ['Talks'],
    },
  });
}

console.log(`Demo account: ${DEMO.email} / ${DEMO.password}\nPublic page: /event/${slug}`);
await mongoose.disconnect();
