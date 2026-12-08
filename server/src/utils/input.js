// Small helpers for reading untrusted request data.

export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors; // optional { field: message }
  }
}

// Always returns a trimmed string, so an object like { $ne: null } sent by an
// attacker can never reach a database query.
export const text = (value, max = 200) =>
  typeof value === 'string' || typeof value === 'number' ? String(value).trim().slice(0, max) : '';

// Only http(s) links, which blocks javascript: URLs
export function safeLink(value) {
  let url = text(value, 500);
  // "example.com" has no scheme, so assume https
  if (url && !/^[a-z][a-z0-9+.-]*:/i.test(url)) url = `https://${url}`;
  return /^https?:\/\//i.test(url) ? url : '';
}

// An image we stored ourselves, or an https image
export function safeImage(value) {
  const url = text(value, 500);
  return /^\/uploads\/[\w.-]+$/.test(url) || /^https:\/\//i.test(url) ? url : '';
}

export function wholeNumber(value, { min = 0, max = 100000 } = {}) {
  const number = Number(value);
  return value !== '' && Number.isInteger(number) && number >= min && number <= max ? number : null;
}

export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function throwIfErrors(errors) {
  if (Object.keys(errors).length > 0) {
    throw new HttpError(400, 'Please fix the highlighted fields', errors);
  }
}
