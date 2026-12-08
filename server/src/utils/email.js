import nodemailer from 'nodemailer';
import { config } from '../config.js';

const { smtp } = config;

const transport = smtp.host
  ? nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      auth: { user: smtp.user, pass: smtp.pass },
    })
  : null;

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function sendConfirmationEmail(registration, event) {
  const rows = [
    ['Registration ID', registration.registrationId],
    ['Ticket', registration.ticketName],
    ['Date', `${event.date}, ${event.startTime} to ${event.endTime} IST`],
    [event.mode === 'online' ? 'Joining details' : 'Venue', event.venue],
  ];
  const link = `${config.appUrl}/confirmation/${registration.registrationId}`;

  const message = {
    from: smtp.from,
    to: registration.email,
    subject: `You are registered for ${event.name}`,
    text: [
      `Hi ${registration.name},`,
      `Your registration for ${event.name} is confirmed.`,
      ...rows.map(([label, value]) => `${label}: ${value}`),
      link,
    ].join('\n'),
    html: `
      <p>Hi ${escapeHtml(registration.name)},</p>
      <p>Your registration for <strong>${escapeHtml(event.name)}</strong> is confirmed.</p>
      <table cellpadding="6">
        ${rows.map(([l, v]) => `<tr><td>${l}</td><td><strong>${escapeHtml(v)}</strong></td></tr>`).join('')}
      </table>
      <p><a href="${escapeHtml(link)}">View your confirmation</a></p>`,
  };

  if (!transport) {
    if (!config.isTest) console.log(`[email not configured] ${message.to}\n${message.text}`);
    return;
  }
  await transport.sendMail(message);
}
