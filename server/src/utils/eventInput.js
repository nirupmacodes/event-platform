// Turns request bodies into clean data for the Event model, or throws a 400.

import crypto from 'node:crypto';
import {
  EVENT_CATEGORIES, FIELD_TYPES, FONTS, DEFAULT_FORM_FIELDS, DEFAULT_THEME,
  LOCKED_FIELD_KEYS, OPTION_TYPES, SECTION_TYPES, TEMPLATES,
} from '../../../shared/constants.js';
import { isEmail, isPhone } from '../../../shared/validate.js';
import { HttpError, safeImage, safeLink, text, throwIfErrors, wholeNumber } from './input.js';

const list = (value, max) => (Array.isArray(value) ? value.slice(0, max) : []);
const randomId = () => crypto.randomBytes(4).toString('hex');

export function parseDetails(body = {}) {
  const data = {
    name: text(body.name, 120),
    description: text(body.description, 3000),
    category: text(body.category),
    date: text(body.date, 10),
    startTime: text(body.startTime, 5),
    endTime: text(body.endTime, 5),
    mode: text(body.mode),
    venue: text(body.venue, 300),
    organizerName: text(body.organizerName, 120),
    contactEmail: text(body.contactEmail),
    contactPhone: text(body.contactPhone, 20),
    bannerUrl: safeImage(body.bannerUrl),
    logoUrl: safeImage(body.logoUrl),
  };

  const errors = {};
  if (data.name.length < 3) errors.name = 'Enter at least 3 characters';
  if (!data.description) errors.description = 'Description is required';
  if (!EVENT_CATEGORIES.includes(data.category)) errors.category = 'Choose a category';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date) || Number.isNaN(Date.parse(data.date))) {
    errors.date = 'Choose a date';
  }
  const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  if (!isTime(data.startTime)) errors.startTime = 'Choose a start time';
  if (!isTime(data.endTime)) errors.endTime = 'Choose an end time';
  else if (data.endTime <= data.startTime) errors.endTime = 'Must be after the start time';
  if (!['online', 'offline'].includes(data.mode)) errors.mode = 'Choose online or offline';
  if (!data.venue) errors.venue = 'Venue or meeting link is required';
  if (!data.organizerName) errors.organizerName = 'Organizer name is required';
  if (!isEmail(data.contactEmail)) errors.contactEmail = 'Enter a valid email address';
  if (!isPhone(data.contactPhone)) errors.contactPhone = 'Enter a valid phone number';
  throwIfErrors(errors);

  // Event times are entered in Indian Standard Time
  data.endsAt = new Date(`${data.date}T${data.endTime}:00+05:30`);
  return data;
}

/**
 * Applies new ticket settings to an event while keeping the seats already taken.
 */
export function parseTickets(body = {}, event) {
  const errors = {};

  const toDate = (value, key) => {
    if (!value) return null;
    const date = new Date(text(value, 40));
    if (Number.isNaN(date.getTime())) errors[key] = 'Enter a valid date';
    return date;
  };
  const registrationStart = toDate(body.registrationStart, 'registrationStart');
  const registrationEnd = toDate(body.registrationEnd, 'registrationEnd');
  if (registrationStart && registrationEnd && registrationEnd <= registrationStart) {
    errors.registrationEnd = 'Must be after the start';
  }

  const used = event.maxRegistrations - event.seatsLeft;
  const maxRegistrations = wholeNumber(body.maxRegistrations, { min: 1 });
  if (maxRegistrations === null) errors.maxRegistrations = 'Enter a whole number above 0';
  else if (maxRegistrations < used) errors.maxRegistrations = `${used} people have already registered`;

  const existing = new Map(event.tickets.map((ticket) => [String(ticket._id), ticket]));
  const tickets = list(body.tickets, 20).map((input, index) => {
    const old = existing.get(String(input?._id));
    existing.delete(String(input?._id));

    const name = text(input?.name, 60);
    const quantity = wholeNumber(input?.quantity);
    const taken = old ? old.quantity - old.remaining : 0;
    if (!name) errors[`tickets.${index}.name`] = 'Name is required';
    if (quantity === null) errors[`tickets.${index}.quantity`] = 'Enter a whole number';
    else if (quantity < taken) errors[`tickets.${index}.quantity`] = `${taken} already registered`;

    return {
      ...(old && { _id: old._id }),
      name,
      description: text(input?.description, 200),
      quantity,
      remaining: quantity - taken,
    };
  });

  if (tickets.length === 0) errors.tickets = 'Add at least one ticket category';
  // Whatever is left in the map was removed by the organizer
  for (const removed of existing.values()) {
    if (removed.quantity > removed.remaining) {
      errors.tickets = `"${removed.name}" has registrations and cannot be removed`;
    }
  }
  throwIfErrors(errors);

  return {
    tickets,
    maxRegistrations,
    seatsLeft: maxRegistrations - used,
    registrationStart,
    registrationEnd,
  };
}

export function parseFormFields(body = {}) {
  const errors = {};
  const seen = new Set();

  const fields = list(body.formFields, 30).map((input, index) => {
    let key = text(input?.key, 40);
    if (!/^\w+$/.test(key) || seen.has(key)) key = `f_${randomId()}`;
    seen.add(key);

    const locked = DEFAULT_FORM_FIELDS.find((f) => f.key === key && LOCKED_FIELD_KEYS.includes(key));
    const type = locked ? locked.type : text(input?.type);
    const label = text(input?.label, 100);
    const options = OPTION_TYPES.includes(type)
      ? [...new Set(list(input?.options, 50).map((o) => text(o, 100)).filter(Boolean))]
      : [];

    if (!label) errors[`formFields.${index}.label`] = 'Label is required';
    if (!Object.hasOwn(FIELD_TYPES, type)) errors[`formFields.${index}.type`] = 'Choose a type';
    if (OPTION_TYPES.includes(type) && options.length === 0) {
      errors[`formFields.${index}.options`] = 'Add at least one option';
    }

    const field = { key, label, type, options, required: locked ? true : Boolean(input?.required) };
    for (const rule of ['min', 'max']) {
      const raw = input?.[rule];
      if (raw !== '' && raw != null && Number.isFinite(Number(raw))) field[rule] = Number(raw);
    }
    if (field.min > field.max) errors[`formFields.${index}.max`] = 'Max is smaller than min';
    return field;
  });

  for (const key of LOCKED_FIELD_KEYS) {
    if (!seen.has(key)) throw new HttpError(400, 'The name and email fields cannot be removed');
  }
  throwIfErrors(errors);
  return fields;
}

function parseContent(definitions, input = {}) {
  const cleaners = {
    text: (v) => text(v, 200),
    textarea: (v) => text(v, 3000),
    image: safeImage,
    link: safeLink,
  };
  return Object.fromEntries(definitions.map(({ key, kind }) => [key, cleaners[kind](input?.[key])]));
}

export function parsePage(body = {}) {
  const color = (value, fallback) => (/^#[0-9a-f]{6}$/i.test(value) ? value : fallback);
  const theme = body.theme ?? {};

  const sections = list(body.sections, 20)
    .filter((section) => Object.hasOwn(SECTION_TYPES, section?.type))
    .map((section) => {
      const definition = SECTION_TYPES[section.type];
      const content = definition.itemFields
        ? { items: list(section.content?.items, 50).map((i) => parseContent(definition.itemFields, i)) }
        : parseContent(definition.fields, section.content);

      return {
        id: /^\w+$/.test(section.id) ? section.id : randomId(),
        type: section.type,
        title: text(section.title, 100) || definition.title,
        content,
      };
    });

  return {
    template: Object.hasOwn(TEMPLATES, body.template) ? body.template : 'classic',
    heading: text(body.heading, 150),
    subheading: text(body.subheading, 250),
    highlights: list(body.highlights, 10).map((h) => text(h, 150)).filter(Boolean),
    theme: {
      primaryColor: color(theme.primaryColor, DEFAULT_THEME.primaryColor),
      backgroundColor: color(theme.backgroundColor, DEFAULT_THEME.backgroundColor),
      textColor: color(theme.textColor, DEFAULT_THEME.textColor),
      font: Object.hasOwn(FONTS, theme.font) ? theme.font : DEFAULT_THEME.font,
    },
    sections,
  };
}

/** What a brand new event starts with, so it can be published right away. */
export function defaultEventSettings(details) {
  return {
    maxRegistrations: 100,
    seatsLeft: 100,
    tickets: [{ name: 'General', quantity: 100, remaining: 100 }],
    formFields: DEFAULT_FORM_FIELDS,
    page: {
      template: 'classic',
      heading: details.name,
      subheading: '',
      highlights: [],
      theme: DEFAULT_THEME,
      sections: [
        { id: randomId(), type: 'about', title: SECTION_TYPES.about.title,
          content: { text: details.description, imageUrl: '' } },
        { id: randomId(), type: 'contact', title: SECTION_TYPES.contact.title,
          content: { text: '', email: details.contactEmail, phone: details.contactPhone } },
      ],
    },
  };
}
