// Lists used by both the server (to validate) and the client (to build the UI).

export const EVENT_CATEGORIES = [
  'Technology', 'Business', 'Education', 'Cultural', 'Sports', 'Workshop', 'Other',
];

export const FIELD_TYPES = {
  short_text: 'Short text',
  long_text: 'Long text',
  email: 'Email',
  phone: 'Phone',
  number: 'Number',
  dropdown: 'Dropdown',
  radio: 'Radio buttons',
  checkbox: 'Checkboxes',
  date: 'Date',
};

// Field types that need a list of options
export const OPTION_TYPES = ['dropdown', 'radio', 'checkbox'];

// Every form has these two: they identify the participant and receive the email.
export const LOCKED_FIELD_KEYS = ['name', 'email'];

export const DEFAULT_FORM_FIELDS = [
  { key: 'name', label: 'Full name', type: 'short_text', required: true, options: [] },
  { key: 'email', label: 'Email', type: 'email', required: true, options: [] },
  { key: 'phone', label: 'Phone', type: 'phone', required: true, options: [] },
];

export const TEMPLATES = {
  classic: 'Classic (banner on top, single column)',
  modern: 'Modern (full-width hero, section cards)',
};

export const FONTS = {
  inter: "'Inter', system-ui, sans-serif",
  poppins: "'Poppins', system-ui, sans-serif",
  playfair: "'Playfair Display', Georgia, serif",
  mono: "ui-monospace, 'Cascadia Mono', Consolas, monospace",
};

export const DEFAULT_THEME = {
  primaryColor: '#4f46e5',
  backgroundColor: '#ffffff',
  textColor: '#1f2937',
  font: 'inter',
};

// Describes the content of each landing page section. The editor builds its
// inputs from this, and the server only accepts the keys listed here.
//   kind: text | textarea | image | link
export const SECTION_TYPES = {
  about: {
    title: 'About the Event',
    fields: [
      { key: 'text', label: 'Text', kind: 'textarea' },
      { key: 'imageUrl', label: 'Image', kind: 'image' },
    ],
  },
  schedule: {
    title: 'Event Schedule',
    itemName: 'schedule item',
    itemFields: [
      { key: 'time', label: 'Time', kind: 'text' },
      { key: 'title', label: 'Title', kind: 'text' },
      { key: 'description', label: 'Description', kind: 'textarea' },
    ],
  },
  speakers: {
    title: 'Speakers & Guests',
    itemName: 'speaker',
    itemFields: [
      { key: 'name', label: 'Name', kind: 'text' },
      { key: 'role', label: 'Role', kind: 'text' },
      { key: 'imageUrl', label: 'Photo', kind: 'image' },
    ],
  },
  sponsors: {
    title: 'Sponsors',
    itemName: 'sponsor',
    itemFields: [
      { key: 'name', label: 'Name', kind: 'text' },
      { key: 'website', label: 'Website', kind: 'link' },
      { key: 'imageUrl', label: 'Logo', kind: 'image' },
    ],
  },
  venue: {
    title: 'Venue Details',
    fields: [
      { key: 'text', label: 'Directions and details', kind: 'textarea' },
      { key: 'mapUrl', label: 'Map link', kind: 'link' },
      { key: 'imageUrl', label: 'Image', kind: 'image' },
    ],
  },
  faq: {
    title: 'FAQs',
    itemName: 'question',
    itemFields: [
      { key: 'question', label: 'Question', kind: 'text' },
      { key: 'answer', label: 'Answer', kind: 'textarea' },
    ],
  },
  contact: {
    title: 'Contact Information',
    fields: [
      { key: 'text', label: 'Message', kind: 'textarea' },
      { key: 'email', label: 'Email', kind: 'text' },
      { key: 'phone', label: 'Phone', kind: 'text' },
    ],
  },
};
