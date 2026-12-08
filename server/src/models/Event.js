import mongoose from 'mongoose';
import { DEFAULT_THEME, FIELD_TYPES, TEMPLATES } from '../../../shared/constants.js';

// Tickets, form fields and page sections are embedded: they are small, always
// loaded together with their event, and never shared between events.

const ticketSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  quantity: { type: Number, required: true, min: 0 },
  remaining: { type: Number, required: true, min: 0 },
});

const formFieldSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, required: true, enum: Object.keys(FIELD_TYPES) },
    required: { type: Boolean, default: false },
    options: [String],
    min: Number,
    max: Number,
  },
  { _id: false },
);

const sectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: { type: String, required: true },
    title: { type: String, default: '' },
    content: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { _id: false, minimize: false },
);

const pageSchema = new mongoose.Schema(
  {
    template: { type: String, enum: Object.keys(TEMPLATES), default: 'classic' },
    heading: { type: String, default: '' },
    subheading: { type: String, default: '' },
    highlights: [String],
    theme: {
      primaryColor: { type: String, default: DEFAULT_THEME.primaryColor },
      backgroundColor: { type: String, default: DEFAULT_THEME.backgroundColor },
      textColor: { type: String, default: DEFAULT_THEME.textColor },
      font: { type: String, default: DEFAULT_THEME.font },
    },
    sections: [sectionSchema],
  },
  { _id: false },
);

const eventSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    slug: { type: String, required: true, unique: true },

    name: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, required: true },
    date: { type: String, required: true }, // YYYY-MM-DD, IST
    startTime: { type: String, required: true }, // HH:mm
    endTime: { type: String, required: true },
    endsAt: { type: Date, required: true }, // used to sort upcoming and past
    mode: { type: String, enum: ['online', 'offline'], required: true },
    venue: { type: String, required: true },
    organizerName: { type: String, required: true },
    contactEmail: { type: String, required: true },
    contactPhone: { type: String, required: true },
    bannerUrl: { type: String, default: '' },
    logoUrl: { type: String, default: '' },

    status: { type: String, enum: ['draft', 'published', 'cancelled'], default: 'draft' },
    registrationsClosed: { type: Boolean, default: false },
    registrationStart: { type: Date, default: null },
    registrationEnd: { type: Date, default: null },
    maxRegistrations: { type: Number, required: true, min: 1 },
    // maxRegistrations minus registrations so far. Reaching 0 stops sign-ups.
    seatsLeft: { type: Number, required: true, min: 0 },

    tickets: [ticketSchema],
    formFields: [formFieldSchema],
    page: { type: pageSchema, required: true },
  },
  { timestamps: true },
);

eventSchema.index({ organization: 1, endsAt: -1 });

export const Event = mongoose.model('Event', eventSchema);
