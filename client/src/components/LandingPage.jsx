// Draws an event's landing page. The public page, the full preview and the live
// preview in the builder all use this, so they always look the same.

import { FONTS } from '@shared/constants.js';
import { formatDate } from '../format.js';
import RegistrationForm from './RegistrationForm.jsx';

const grid = 'grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4';
const prose = 'whitespace-pre-line break-words';

// How each section type is drawn
const SECTIONS = {
  about: ({ text, imageUrl }) => (
    <>
      <p className={prose}>{text}</p>
      {imageUrl && <img src={imageUrl} alt="" className="mt-4 w-full rounded-xl" />}
    </>
  ),
  schedule: ({ items = [] }) => (
    <ol className="space-y-4">
      {items.map((item, i) => (
        <li key={i} className="border-l-4 pl-4" style={{ borderColor: 'var(--primary)' }}>
          <p className="text-sm font-semibold" style={{ color: 'var(--primary)' }}>{item.time}</p>
          <p className="font-semibold">{item.title}</p>
          <p className={`text-sm opacity-80 ${prose}`}>{item.description}</p>
        </li>
      ))}
    </ol>
  ),
  speakers: ({ items = [] }) => (
    <div className={grid}>
      {items.map((speaker, i) => (
        <div key={i} className="text-center">
          {speaker.imageUrl && <img src={speaker.imageUrl} alt={speaker.name} className="mx-auto mb-2 size-28 rounded-full object-cover" />}
          <p className="font-semibold">{speaker.name}</p>
          <p className="text-sm opacity-70">{speaker.role}</p>
        </div>
      ))}
    </div>
  ),
  sponsors: ({ items = [] }) => (
    <div className={grid}>
      {items.map((sponsor, i) => {
        const body = (
          <>
            {sponsor.imageUrl && <img src={sponsor.imageUrl} alt="" className="mx-auto mb-2 h-16 object-contain" />}
            <span className="font-semibold">{sponsor.name}</span>
          </>
        );
        return sponsor.website ? (
          <a key={i} href={sponsor.website} target="_blank" rel="noreferrer" className="text-center underline">{body}</a>
        ) : (
          <div key={i} className="text-center">{body}</div>
        );
      })}
    </div>
  ),
  venue: ({ text, mapUrl, imageUrl }, event) => (
    <>
      <p className="font-semibold">{event.venue}</p>
      <p className={prose}>{text}</p>
      {mapUrl && <a href={mapUrl} target="_blank" rel="noreferrer" className="underline" style={{ color: 'var(--primary)' }}>Open map</a>}
      {imageUrl && <img src={imageUrl} alt="" className="mt-4 w-full rounded-xl" />}
    </>
  ),
  faq: ({ items = [] }) => (
    <div className="space-y-2">
      {items.map((item, i) => (
        <details key={i} className="rounded-lg border border-current/20 p-3">
          <summary className="cursor-pointer font-semibold">{item.question}</summary>
          <p className={`mt-2 ${prose}`}>{item.answer}</p>
        </details>
      ))}
    </div>
  ),
  contact: ({ text, email, phone }) => (
    <>
      <p className={prose}>{text}</p>
      {email && <p>Email: <a className="underline" href={`mailto:${email}`}>{email}</a></p>}
      {phone && <p>Phone: <a className="underline" href={`tel:${phone}`}>{phone}</a></p>}
    </>
  ),
};

function Hero({ event, modern }) {
  const { page, bannerUrl, logoUrl } = event;
  const facts = [
    formatDate(event.date),
    `${event.startTime} – ${event.endTime} IST`,
    event.mode === 'online' ? 'Online' : event.venue,
    event.category,
  ];

  const content = (
    <div className="mx-auto max-w-3xl px-4 py-8 text-center">
      {logoUrl && <img src={logoUrl} alt="" className="mx-auto mb-4 size-20 rounded-xl bg-white object-cover" />}
      <h1 className="text-3xl font-bold break-words sm:text-5xl">{page.heading || event.name}</h1>
      {page.subheading && <p className="mt-3 text-lg opacity-90">{page.subheading}</p>}
      <p className="mt-4 text-sm font-medium">{facts.join('  •  ')}</p>
      <a href="#register" className="mt-6 inline-block rounded-lg px-6 py-3 font-semibold" style={modern ? { background: '#fff', color: 'var(--primary)' } : { background: 'var(--primary)', color: '#fff' }}>
        Register now
      </a>
    </div>
  );

  if (modern) {
    // Banner behind the text, darkened so the text stays readable
    const background = bannerUrl
      ? `linear-gradient(rgba(0,0,0,.55), rgba(0,0,0,.55)), url("${encodeURI(bannerUrl)}") center / cover`
      : 'var(--primary)';
    return <header className="py-10 text-white" style={{ background }}>{content}</header>;
  }
  return (
    <header>
      {bannerUrl && <img src={bannerUrl} alt="" className="max-h-96 w-full object-cover" />}
      {content}
    </header>
  );
}

export default function LandingPage({ event, registration, preview = false }) {
  const { page } = event;
  const highlights = page.highlights.filter((h) => h.trim()); // blank lines while typing
  const modern = page.template === 'modern';
  const sectionClass = modern ? 'rounded-2xl border border-current/10 p-5 shadow-sm sm:p-8' : 'py-4';
  const heading = (title) => <h2 className="mb-4 text-2xl font-bold" style={{ color: 'var(--primary)' }}>{title}</h2>;

  return (
    <div
      style={{
        '--primary': page.theme.primaryColor,
        background: page.theme.backgroundColor,
        color: page.theme.textColor,
        fontFamily: FONTS[page.theme.font],
      }}
    >
      {event.status === 'cancelled' && (
        <p className="bg-red-600 p-3 text-center font-semibold text-white">This event has been cancelled.</p>
      )}
      <Hero event={event} modern={modern} />

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        {highlights.length > 0 && (
          <ul className={grid}>
            {highlights.map((highlight, i) => (
              <li key={i} className="rounded-xl p-4 text-center font-semibold text-white" style={{ background: 'var(--primary)' }}>
                {highlight}
              </li>
            ))}
          </ul>
        )}

        {page.sections.map((section) => (
          <section key={section.id} className={sectionClass}>
            {heading(section.title)}
            {SECTIONS[section.type](section.content || {}, event)}
          </section>
        ))}

        <section id="register" className={sectionClass}>
          {heading('Register')}
          {registration.open ? (
            <>
              <p className="mb-4 font-medium">{event.seatsLeft} seats remaining</p>
              <RegistrationForm event={event} preview={preview} />
            </>
          ) : (
            <p className="rounded-lg border border-current/20 p-4 font-medium">{registration.message}</p>
          )}
        </section>
      </main>

      <footer className="border-t border-current/10 p-6 text-center text-sm opacity-70">
        Organized by {event.organizerName} · {event.contactEmail} · {event.contactPhone}
      </footer>
    </div>
  );
}
