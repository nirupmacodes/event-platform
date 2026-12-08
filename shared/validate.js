// Validation used by BOTH the browser (instant feedback) and the server (the
// check that actually protects the data), so the rules can never drift apart.

import { OPTION_TYPES } from './constants.js';

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

// 7 to 15 digits, with an optional leading + and spaces or dashes in between
export const isPhone = (value) =>
  /^\+?[\d\s-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''));

const MAX_LENGTH = { short_text: 200, long_text: 2000, email: 200, phone: 20 };

function checkValue(field, value) {
  const { type, min, max } = field;
  const hasMin = typeof min === 'number';
  const hasMax = typeof max === 'number';

  if (type === 'email' && !isEmail(value)) return 'Enter a valid email address';
  if (type === 'phone' && !isPhone(value)) return 'Enter a valid phone number';
  if (type === 'date' && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)))) {
    return 'Enter a valid date';
  }
  if (type === 'number') {
    const number = Number(value);
    if (!Number.isFinite(number)) return 'Enter a number';
    if (hasMin && number < min) return `Must be at least ${min}`;
    if (hasMax && number > max) return `Must be at most ${max}`;
  }
  if (type === 'short_text' || type === 'long_text') {
    if (hasMin && value.length < min) return `Enter at least ${min} characters`;
    if (hasMax && value.length > max) return `Enter at most ${max} characters`;
  }
  if (MAX_LENGTH[type] && value.length > MAX_LENGTH[type]) return 'This answer is too long';
  if (OPTION_TYPES.includes(type) && type !== 'checkbox' && !field.options.includes(value)) {
    return 'Choose one of the options';
  }
  return null;
}

/**
 * Checks submitted answers against the event's form fields.
 * @param fields the event's formFields
 * @param input  object of { fieldKey: value }
 * @returns errors keyed by field, and clean answers ready to be saved
 */
export function validateAnswers(fields, input = {}) {
  const errors = {};
  const answers = [];

  for (const field of fields) {
    const raw = input[field.key];
    let value;

    if (field.type === 'checkbox') {
      const selected = Array.isArray(raw) ? raw.map(String) : [];
      value = field.options.filter((option) => selected.includes(option));
    } else {
      value = typeof raw === 'string' || typeof raw === 'number' ? String(raw).trim() : '';
    }

    if (value.length === 0) {
      if (field.required) errors[field.key] = `${field.label} is required`;
    } else if (field.type !== 'checkbox') {
      const error = checkValue(field, value);
      if (error) errors[field.key] = error;
    }

    // Label and type are copied so old answers stay readable if the form changes
    answers.push({ key: field.key, label: field.label, type: field.type, value });
  }

  return { errors, answers, isValid: Object.keys(errors).length === 0 };
}
