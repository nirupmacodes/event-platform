# Event Management & Registration Platform

Organizations sign up, create events, design a public landing page and registration
form without code, collect free registrations, and manage participants from a dashboard.

**Live site:** https://event-platform-xs5p.onrender.com
(demo event: https://event-platform-xs5p.onrender.com/event/techfest-2027).
It runs on a free plan, so the first visit after a quiet period can take about a minute.
Confirmation emails go to a Mailtrap sandbox, not to real inboxes.

## Tech stack and why

| Part | Choice | Reason |
|---|---|---|
| Frontend | React 19, Vite, React Router, Tailwind CSS | Component reuse; no state library needed at this size |
| Backend | Node.js, Express 5 | Small and explicit; async errors reach one error handler |
| Database | MongoDB with Mongoose | See below |
| Auth | bcrypt hashes, JWT in an HTTP-only cookie | Page scripts cannot read the session |
| Images | Multer, then Cloudinary (local disk in development) | Free hosts do not keep files on disk |
| Email | Nodemailer over SMTP (Mailtrap sandbox) | Works with any provider |

**Why MongoDB:** every event has its own form fields and page sections, which fit
naturally in documents. Tickets are embedded in the event, so one atomic update can
check and take a seat from both the ticket category and the event limit. That
prevents overbooking without multi-document transactions.

## Run locally

Needs Node.js 22.12 or newer, and MongoDB (Docker, a local install, or Atlas).

```bash
npm install           # root tools
npm run setup         # server and client packages
cp .env.example .env  # PowerShell: Copy-Item .env.example .env
docker compose up -d  # starts MongoDB; skip if MONGODB_URI points elsewhere
npm run seed          # demo account and event
npm run dev           # app on http://localhost:5173, API on port 5000
```

Without SMTP settings, confirmation emails are printed in the server console.
Without `CLOUDINARY_URL`, images are saved in `server/uploads`.

`npm test` runs the API tests against a separate `event-platform-test` database.

## Test credentials

Created by `npm run seed`:

- Email: `demo@example.com`
- Password: `Demo@12345`
- Public page: `/event/techfest-2027`

## Deploy (Render + MongoDB Atlas)

1. Create a free Atlas cluster, a database user, and allow network access from Render.
2. In Render, choose **New > Blueprint** and pick this repository (`render.yaml`).
3. Enter `MONGODB_URI`, `CLOUDINARY_URL` and the `SMTP_*` values when asked.
4. To add the demo data, run `npm run seed` locally with `MONGODB_URI` set to the Atlas address.

## Database schema

```mermaid
erDiagram
    ORGANIZATION ||--o{ EVENT : owns
    EVENT ||--o{ REGISTRATION : receives
    ORGANIZATION ||--o{ REGISTRATION : "scoped to"
    EVENT ||--|{ TICKET : embeds
    EVENT ||--|{ FORM_FIELD : embeds
    EVENT ||--|| PAGE : embeds
    PAGE ||--o{ SECTION : embeds

    ORGANIZATION {
        string name
        string email UK
        string phone
        string passwordHash
        string logoUrl
        string description
    }
    EVENT {
        ObjectId organization FK
        string slug UK
        string name
        string date
        date endsAt
        string status "draft, published, cancelled"
        boolean registrationsClosed
        date registrationStart
        date registrationEnd
        number maxRegistrations
        number seatsLeft
    }
    TICKET {
        ObjectId _id
        string name
        number quantity
        number remaining
    }
    FORM_FIELD {
        string key
        string label
        string type
        boolean required
        array options
        number min
        number max
    }
    PAGE {
        string template
        string heading
        array highlights
        object theme
    }
    SECTION {
        string id
        string type
        string title
        object content
    }
    REGISTRATION {
        string registrationId UK
        ObjectId event FK
        ObjectId organization FK
        ObjectId ticketId
        string name
        string email "unique per event"
        string phone
        array answers "key, label, type, value"
    }
```

## Project structure

```
shared/          rules used by both sides: field types, validation, registration state
server/src/
  models/        Mongoose schemas
  routes/        auth, events, participants, public, dashboard
  services/      registration with seat limits
  middleware/    session check, image upload
  utils/         input cleaning, CSV, email
server/tests/    API tests
client/src/
  components/    UI pieces, landing page, registration form
  pages/         screens; pages/manage has the tabs for one event
```

## API

Routes marked (auth) need a logged-in organization and only ever return its own data.

| Method and path | Purpose |
|---|---|
| `POST /api/auth/signup`, `/login`, `/logout`; `GET /me` | Account and session |
| `GET /api/dashboard` (auth) | Totals, upcoming and past events, recent registrations |
| `GET, POST /api/events` (auth) | List and create |
| `GET, PUT, DELETE /api/events/:id` (auth) | Read, edit details, delete |
| `PUT /api/events/:id/tickets`, `/form`, `/page` (auth) | Tickets, form builder, page builder |
| `POST /api/events/:id/status` (auth) | publish, unpublish, close, reopen, cancel |
| `GET /api/events/:id/stats`, `/registrations`, `/registrations.csv` (auth) | Stats, search and filters, export |
| `POST /api/uploads` (auth) | Image upload |
| `GET /api/public/events/:slug`, `POST .../register` | Public page and registration |
| `GET /api/public/registrations/:registrationId` | Confirmation page |

## Security

- Passwords are hashed with bcrypt and never returned by the API.
- Every organizer query is filtered by the logged-in organization; other events give 404.
- All input is validated and cleaned on the server; only known fields are saved.
- Links must be http(s); uploads are checked by file content and limited to 2 MB.
- CSV cells that look like spreadsheet formulas are neutralised.
- Login, sign-up and registration are rate limited. Secrets live only in `.env`.

## Features

**Completed**

- Organization sign-up, login, logout and dashboard
- Step-by-step event creation with banner and logo
- Landing page builder: two templates, all seven section types, add, remove and reorder
  (buttons and drag-and-drop), colours, fonts, live and full-page preview
- Form builder: nine field types, mandatory or optional, custom options, min/max rules
- Ticket categories, per-category and per-event limits, registration window, seats left
- Readable public URL, publish, unpublish, close, cancel and delete
- Registration with unique ID, confirmation page and email
- Per-event stats, registrations-over-time chart, search, filters and CSV export
- API tests for access control, seat limits, validation, export and uploads

**Skipped**

- Admin panel
- QR code tickets
- File-upload form fields
- Multiple event images and promotional video link

**Known issues**

- The live site has no Cloudinary account configured, so uploaded images are lost when it restarts.
- Images that are replaced or removed stay in storage.
- A failed confirmation email is logged and not retried.
- There is no password reset or email verification.
- Render's free service sleeps when idle, so the first visit can take about a minute.

## Assumptions

- Event dates and times are in Indian Standard Time.
- Name and email are always collected; they identify the participant.
- One registration per email address per event.
- If no registration end date is set, registration closes when the event ends.
- An event's public URL does not change when it is renamed.
- A ticket category with registrations cannot be removed.
- Removing a form field keeps the answers already collected, and they still appear in the export.
