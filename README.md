# EventHub — Event Management & Registration Platform

A full-stack web app where organizations register, create events, publish public
landing pages, collect registrations through dynamic forms, and manage everything
from a dashboard. Built as the take-home hiring assignment for **Addon Shareware
Private Limited** (received 8 Dec 2026, due 11 Dec 2026).

**Live demo:** _(deployment link added after the production database is provisioned — see "Deployment status" below)_

## What it does (end to end)

1. An organization signs up (name, email, phone, password, logo, description) and signs in.
2. It creates an event (details, venue, online/offline, banner/logo, registration window, capacity).
3. It builds the event's landing page — sections (About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact), two templates, colors/fonts, add/remove/reorder, live preview.
4. It builds the registration form — standard fields (name, email, phone, college, course, year, company, designation, age, gender, address) or custom ones, 9 field types, mandatory/optional, custom options, validation.
5. It sets ticket categories (General / Student / VIP…) with per-category quantities.
6. It publishes the event at a readable public URL (`/event/techfest-2027`). Anyone can open it without logging in, see remaining seats, pick a ticket and register.
7. The participant gets a unique registration ID, a confirmation page with a QR code, and a confirmation email (sandbox-logged when no SMTP is configured).
8. The organizer manages the event from a dashboard — per-category stats, seats remaining, participant list with search/filter, CSV export, and publish/unpublish/close/cancel/delete.

## Tech stack (and why)

| Layer | Choice | Reason |
|---|---|---|
| Framework | **Next.js 16 (App Router, TypeScript)** | One deployable unit: React UI + API routes, server components for data fetching, built-in routing. |
| Styling | **Tailwind CSS 4** | Fast, consistent, responsive UI without a component-library dependency. |
| Database | **PostgreSQL (Neon free tier in production)** | Relational data (orgs → events → forms/tickets/registrations) fits a relational model; JSON columns hold the flexible landing-page config and registration answers. |
| ORM | **Prisma 6** | Typed queries, a single `schema.prisma` as the source of truth, and migrations via `db push`. |
| Auth | **JWT in an httpOnly cookie + bcrypt** | No external auth provider, no cost, and passwords are never stored in plain text. |
| Email | **Nodemailer (+ optional SMTP)** | Real SMTP when `SMTP_*` is set; otherwise emails are recorded in an `EmailLog` table (sandbox mode, allowed by the brief) and visible in the dashboard. |
| File uploads | **Base64 data URIs in the DB (≤ 2 MB)** | No paid storage bucket needed; works on Vercel's ephemeral filesystem. |
| QR tickets | **`qrcode` package** | Generates a QR code from the registration ID on the confirmation page. |
| Hosting | **Vercel (free tier)** | Native Next.js hosting; preview + production deployments from GitHub. |

## Run it locally

```bash
# 1. Clone and install
git clone https://github.com/yadavshruti6/addon-event-platform.git
cd addon-event-platform
npm install

# 2. Start PostgreSQL 16 and create the database
createdb addon_event_platform

# 3. Configure environment
cp .env.example .env
# edit .env — set DATABASE_URL and JWT_SECRET (see .env.example)

# 4. Create the tables and generate the Prisma client
npx prisma db push
npx prisma generate

# 5. (Optional) Seed a test org, an admin account and a sample published event
node scripts/seed.mjs

# 6. Run the dev server
npm run dev
# → http://localhost:3000
```

Build for production: `npm run build` then `npm start`.

## Environment variables

See `.env.example`. The required ones:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (Neon in production, local Postgres in dev). |
| `JWT_SECRET` | Long random string used to sign session cookies. |
| `NEXT_PUBLIC_APP_URL` | Public base URL (used in confirmation emails). |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | Optional — real confirmation emails. When unset, emails are sandbox-logged. |

Never commit `.env`. A `.env.example` is provided.

## Database schema (ER diagram)

```
Organization 1 ──< Event 1 ──< FormField
                   │  │
                   │  ├──< TicketCategory 1 ──< Registration
                   │  │
                   │  └──< Registration (eventId)
                   │  └──< EmailLog
                   │
                   └── landingPage (JSON column on Event)
```

- **Organization** — id, name, email (unique), phone, passwordHash (bcrypt), logo, description, isAdmin, isActive, timestamps.
- **Event** — id, orgId, slug (unique, e.g. `techfest-2027`), name, description, category, date, startTime, endTime, venue, location, mode (ONLINE/OFFLINE), organizerName/Email/Phone, contactInfo, banner, logo, status (DRAFT/PUBLISHED/CLOSED/CANCELLED), registrationStart/End, maxRegistrations, landingPage (JSON: template, theme, sections[]), timestamps.
- **FormField** — id, eventId, key (unique per event), label, type (short_text, long_text, email, phone, number, dropdown, radio, checkbox, date), required, options (JSON string[]), placeholder, order, isBuiltIn.
- **TicketCategory** — id, eventId, name, description, quantity, order.
- **Registration** — id, eventId, ticketCategoryId, registrationId (unique, e.g. `EVT-20261208-A1B2C3`), name, email, phone (denormalised for search), data (JSON — every submitted field), timestamps.
- **EmailLog** — id, eventId, registrationId, to, subject, body, status (LOGGED/SENT), timestamps.

Access control is enforced **on the server**: every org-scoped API route resolves the
session, then loads the event with `where: { id, orgId }`. An org requesting another
org's event gets a 404 (verified by test — see "Testing" below).

## Test credentials

Seeded by `node scripts/seed.mjs` (test accounts only — change the passwords before any real use):

| Account | Email | Password |
|---|---|---|
| Organization | `shrutiyadav7861@gmail.com` | `Shruti@2027` |
| Platform admin | `admin@eventhub.local` | `Admin@1234` |

The seeded organization owns a published sample event: **TechFest 2027** at
`/event/techfest-2027` — full landing page, 7 form fields, 3 ticket categories,
3 sample registrations.

## Features completed

Core modules 1–9 — all complete and verified end to end (see "Testing"):

1. **Org registration & auth** — sign-up, login/logout, bcrypt-hashed passwords, JWT httpOnly cookie, server-side per-org isolation.
2. **Org dashboard** — total/active events, total registrations, upcoming + past events, recent registrations, quick create.
3. **Event creation** — all brief fields, banner/logo upload (≤ 2 MB), registration window, event capacity.
4. **Landing page builder** — 2 templates (classic/modern), all 7 section types, add/remove/reorder (↑ ↓), show/hide, colors + font, live preview using the exact public renderer.
5. **Dynamic form builder** — 9 field types, standard presets + custom questions, mandatory/optional, custom options, client + server validation (required, email/phone format).
6. **Tickets & capacity** — multiple categories, per-category quantity, event cap, registration start/end, remaining seats shown live, auto-stop on sold out / past end date / event full.
7. **Publishing & public link** — unique readable slug URL, public without login, publish/unpublish/close/re-open/cancel/delete.
8. **Participant registration** — all fields saved, unique registration ID, ticket stored, confirmation page, confirmation email (sandbox-logged by default), QR code on the confirmation page (bonus).
9. **Event management dashboard** — per-event stats, per-category bars, seats remaining, participant list with full details, search (name/email/phone), filter (category/date), CSV export, edit event/landing/form/tickets.

Bonus implemented:

- **Admin panel (module 10)** — platform totals, all organizations + events, activate/deactivate organizations. Sign in as the admin account above.
- **QR-code tickets** — QR code of the registration ID on the confirmation page.
- **Registrations-over-time** is not charted (see "Skipped").

## Features skipped / known issues

- **Drag-and-drop section reordering** — up/down buttons are used instead (the brief explicitly allows this).
- **File-upload form fields** — the form builder covers the 9 listed field types; file upload is a listed bonus and was not built.
- **Registrations-over-time chart** — per-category counts and totals are shown; no time-series chart.
- **Multiple event images / promo video link** — single banner + logo only.
- **Real SMTP by default** — confirmation emails are sandbox-logged unless `SMTP_*` is configured (the brief allows a sandbox). The email content is stored in `EmailLog` and is exact.
- **Concurrent-registration race** — the category row is locked (`SELECT … FOR UPDATE`) inside the registration transaction, so two simultaneous requests cannot both take the last seat of a category.
- **Prisma engines** — the sandbox VM's egress proxy resets large binary downloads from `binaries.prisma.sh` when using Node's fetch. The Prisma 6 query/schema engines were downloaded with `curl` and placed in `node_modules/@prisma/engines` and `node_modules/prisma`. On a fresh machine, `npm install` normally downloads them automatically; if the postinstall fails with `ECONNRESET`, re-run it or download the two binaries for the pinned commit with `curl` (see `prisma/README-engines.md` if present). This does not affect the deployed app (Vercel builds with its own network).

## Testing (done locally, 8 Dec 2026)

- `npm run build` — compiles clean, all 25 routes (13 pages + 12 API routes).
- Seed script creates the test org, admin and the published TechFest 2027 event.
- Login as the test org → dashboard shows the event and stats.
- Public event API (`/api/public/events/techfest-2027`) — PUBLISHED, open, 7 fields, ticket counts correct.
- Registration POST — creates a registration with a unique ID (`EVT-20261208-…`), stores every field, decrements seats, logs the confirmation email.
- Validation — a bad email + bad phone is rejected with per-field errors (400).
- CSV export — downloads all participants with every form field as columns.
- Cross-org isolation — a second organization gets 404 when requesting the first org's event and its registrations (server-side, not UI-only).
- Ticket sold-out — the register endpoint returns 409 when a category is full.

## Assumptions

- All registrations are free (no payment gateway), as the brief states.
- Full Name, Email and Phone are locked fields in the form builder — every registration needs them (email for the confirmation, phone for contact). All other fields can be added, removed, reordered or made optional.
- A cancelled event cannot be re-opened; create a new event instead.
- The public URL slug is generated from the event name and stays stable once published (renaming a draft re-slugs it).
- Uploaded images are stored as base64 data URIs in the database (≤ 2 MB each) instead of an object store, to keep the deployment free.
- Timezone: event dates are stored as dates; times are `HH:MM` strings shown as entered.

## Deployment status

- **GitHub:** https://github.com/yadavshruti6/addon-event-platform (public)
- **Live deployment:** pending — the app is fully working locally; production needs a Neon PostgreSQL database, whose connection string is set as `DATABASE_URL` in Vercel. The Vercel project will be linked to this repo and deployed once the database is provisioned.
- **Demo video:** pending — a 3–5 minute walkthrough will be recorded once the live deployment is up.

## Project structure

```
app/
  page.tsx                    public home (published events)
  login/ register/            org auth pages
  dashboard/                  org dashboard, my events, create/edit event
  dashboard/events/[id]/      manage, landing builder, form builder, tickets
  event/[slug]/               public landing page + registration + success (QR)
  admin/                      platform admin panel (bonus)
  api/auth/                   register, login, logout, me
  api/events/                 CRUD, landing, form, tickets, registrations (+CSV)
  api/public/events/[slug]/   public event data + registration
  api/admin/                  organizations + events (admin only)
components/                   UI primitives, EventForm, LandingBuilder,
                              FormBuilder, TicketEditor, RegistrationForm,
                              PublicLanding, EventActions, ParticipantFilter
lib/                          prisma client, auth (JWT/bcrypt), validation (zod),
                              email (Nodemailer/sandbox), slug + defaults
prisma/schema.prisma          the data model
scripts/seed.mjs              test accounts + sample event
```
