// End-to-end API tests. Needs MongoDB running (docker compose up -d).
// Uses its own database, which is deleted afterwards.

import assert from 'node:assert/strict';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.SMTP_HOST = '';
process.env.CLOUDINARY_URL = ''; // keep test uploads on disk
const { config } = await import('../src/config.js');
const { app } = await import('../src/app.js');
const { Registration } = await import('../src/models/Registration.js');

const DB = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/event-platform-test';
let server;
let base;

before(async () => {
  await mongoose.connect(DB);
  await mongoose.connection.dropDatabase();
  await Registration.syncIndexes();
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
});

async function call(method, url, { body, cookie } = {}) {
  const response = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
    body: body && JSON.stringify(body),
  });
  const isJson = response.headers.get('content-type')?.includes('json');
  return {
    status: response.status,
    body: isJson ? await response.json() : await response.text(),
    cookie: response.headers.get('set-cookie')?.split(';')[0],
  };
}

async function signUp(name) {
  const response = await call('POST', '/auth/signup', {
    body: { name, email: `${name}@example.com`, phone: '9876543210', password: 'test-pass-123' },
  });
  assert.equal(response.status, 201);
  return response.cookie;
}

const eventDetails = {
  name: 'TechFest 2027', description: 'A test event', category: 'Technology',
  date: '2099-03-10', startTime: '10:00', endTime: '17:00', mode: 'offline', venue: 'Pune',
  organizerName: 'Team', contactEmail: 'team@example.com', contactPhone: '9876543210',
};

async function createPublishedEvent(cookie, { seats = 100 } = {}) {
  const created = await call('POST', '/events', { cookie, body: eventDetails });
  assert.equal(created.status, 201);
  const { event } = created.body;
  const updated = await call('PUT', `/events/${event._id}/tickets`, {
    cookie,
    body: { maxRegistrations: seats, tickets: event.tickets },
  });
  assert.equal(updated.status, 200);
  await call('POST', `/events/${event._id}/status`, { cookie, body: { action: 'publish' } });
  return updated.body.event;
}

const register = (event, email) =>
  call('POST', `/public/events/${event.slug}/register`, {
    body: {
      ticketId: event.tickets[0]._id,
      answers: { name: 'Asha', email, phone: '9876543210' },
    },
  });

test('one organization cannot see or change another one\'s event', async () => {
  const owner = await signUp('owner');
  const intruder = await signUp('intruder');
  const event = await createPublishedEvent(owner);
  const url = `/events/${event._id}`;

  for (const [method, path] of [
    ['GET', url], ['PUT', url], ['DELETE', url], ['PUT', `${url}/page`], ['PUT', `${url}/form`],
    ['PUT', `${url}/tickets`], ['POST', `${url}/status`], ['GET', `${url}/stats`],
    ['GET', `${url}/registrations`], ['GET', `${url}/registrations.csv`],
  ]) {
    const response = await call(method, path, { cookie: intruder, body: method === 'GET' ? undefined : {} });
    assert.equal(response.status, 404, `${method} ${path}`);
  }
  assert.equal((await call('GET', url)).status, 401);
  assert.equal((await call('GET', url, { cookie: owner })).status, 200);
});

test('simultaneous registrations never exceed the seat limit', async () => {
  const cookie = await signUp('seats');
  const event = await createPublishedEvent(cookie, { seats: 3 });

  const results = await Promise.all(
    Array.from({ length: 12 }, (_, i) => register(event, `person${i}@example.com`)),
  );
  assert.equal(results.filter((r) => r.status === 201).length, 3);
  assert.equal(results.filter((r) => r.status === 409).length, 9);

  const stats = await call('GET', `/events/${event._id}/stats`, { cookie });
  assert.equal(stats.body.total, 3);
  assert.equal(stats.body.seatsLeft, 0);
});

test('duplicate email is rejected without using up a seat', async () => {
  const cookie = await signUp('duplicate');
  const event = await createPublishedEvent(cookie, { seats: 5 });

  const results = await Promise.all([register(event, 'same@example.com'), register(event, 'same@example.com')]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);

  const stats = await call('GET', `/events/${event._id}/stats`, { cookie });
  assert.equal(stats.body.seatsLeft, 4);
});

test('answers are validated on the server', async () => {
  const cookie = await signUp('validation');
  const event = await createPublishedEvent(cookie);

  const response = await call('POST', `/public/events/${event.slug}/register`, {
    body: { ticketId: event.tickets[0]._id, answers: { email: 'not-an-email', phone: '12' } },
  });
  assert.equal(response.status, 400);
  assert.deepEqual(Object.keys(response.body.errors).sort(), ['email', 'name', 'phone']);
});

test('closed and unpublished events refuse registrations', async () => {
  const cookie = await signUp('closing');
  const event = await createPublishedEvent(cookie);
  const setStatus = (action) =>
    call('POST', `/events/${event._id}/status`, { cookie, body: { action } });

  await setStatus('close');
  assert.equal((await register(event, 'a@example.com')).status, 409);
  await setStatus('unpublish');
  assert.equal((await register(event, 'a@example.com')).status, 404);
});

test('CSV export neutralises spreadsheet formulas', async () => {
  const cookie = await signUp('export');
  const event = await createPublishedEvent(cookie);
  await call('POST', `/public/events/${event.slug}/register`, {
    body: {
      ticketId: event.tickets[0]._id,
      answers: { name: '=HYPERLINK("http://x")', email: 'f@example.com', phone: '9876543210' },
    },
  });

  const csv = await call('GET', `/events/${event._id}/registrations.csv`, { cookie });
  assert.match(csv.body, /"'=HYPERLINK\(""http:\/\/x""\)"/);
});

test('uploads accept real images only, and only when logged in', async () => {
  const cookie = await signUp('uploads');
  const upload = (bytes, headers) => {
    const form = new FormData();
    form.append('image', new Blob([bytes], { type: 'image/png' }), 'photo.png');
    return fetch(`${base}/uploads`, { method: 'POST', body: form, headers });
  };
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');

  assert.equal((await upload(png)).status, 401);
  // Claims to be a PNG, but is not
  assert.equal((await upload('<script>alert(1)</script>', { Cookie: cookie })).status, 400);

  const accepted = await upload(png, { Cookie: cookie });
  assert.equal(accepted.status, 201);
  const { url } = await accepted.json();
  await rm(path.join(config.uploadDir, path.basename(url)));
});
