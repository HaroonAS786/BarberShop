# BarberBook

BarberBook is a production-oriented barber shop booking monorepo with a Next.js App Router frontend, NestJS REST API, PostgreSQL, Prisma, JWT auth, role-based dashboards, real availability calculation, Stripe Checkout structure, and seed data.

## Stack

- `apps/web`: Next.js, TypeScript, Tailwind CSS, React Hook Form, Zod, reusable UI components
- `apps/api`: NestJS, TypeScript, Prisma, PostgreSQL, JWT access/refresh tokens, Swagger, Stripe integration structure
- `packages/shared`: shared roles, statuses, schemas, and UI-facing types

## Setup

1. Install dependencies:

```bash
npm install
```

2. Start PostgreSQL:

```bash
docker compose up -d
```

3. Configure environment files:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

4. Generate Prisma client, run migrations, and seed:

```bash
npm run prisma:generate
npm run prisma:migrate -w apps/api
npm run seed
```

5. Run both apps:

```bash
npm run dev
```

Frontend: [http://localhost:3000](http://localhost:3000)  
API: [http://localhost:4000](http://localhost:4000)  
Swagger/OpenAPI: [http://localhost:4000/api/docs](http://localhost:4000/api/docs)

## Environment Variables

API:

- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_REFRESH_SECRET`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `FRONTEND_URL`
- `PORT`

Web:

- `NEXT_PUBLIC_API_URL`

## Seed Logins

All seeded users use `Password123`.

- Super Admin: `super@barberbook.dev`
- Admin: `admin@barberbook.dev`
- Barber: `mateo@barberbook.dev`
- Customer: `customer@barberbook.dev`

## Implemented Features

- Public home, services, service detail, barbers, barber profile, branches, booking, auth, contact, about, FAQ, terms, and privacy pages
- Customer, barber, admin, and super-admin dashboards
- REST APIs for auth, services, categories, barbers, branches, availability, appointments, payments, coupons, reviews, notifications, reports, uploads, audit logs, and admin settings
- Prisma schema and initial SQL migration covering the requested domain models
- Seed script with 3 branches, 8 services, 5 barbers, users, schedules, coupons, holiday, appointment, review, notification, and audit log
- Backend availability calculation that respects branch hours, holidays, barber availability, time off, service duration, buffers, minimum notice, advance window, and existing appointments
- Appointment creation with transaction-level advisory lock and overlap recheck to reduce double-booking risk
- JWT login/register/refresh/logout, password reset, email verification token flow, hashed passwords, hashed refresh tokens, role guards, throttled auth endpoints
- Stripe Checkout creation, webhook handler with signature path, idempotent webhook event storage, payment status updates, and refunds
- Console email/SMS provider abstraction for notifications
- Jest tests for availability calculation, coupon validation, role guard authorization, appointment slot rejection, and webhook idempotency

## API Error Format

Errors return a structured shape:

```json
{
  "success": false,
  "statusCode": 400,
  "path": "/appointments",
  "timestamp": "2026-06-09T00:00:00.000Z",
  "error": {
    "message": "Selected time slot is no longer available."
  }
}
```

## Known Limitations

- Email and SMS providers are console/mock implementations.
- File uploads return a mock URL; connect S3, Cloudinary, or another provider for production.
- Stripe can run in mock mode with the example key; use real test keys and webhook forwarding for end-to-end payment testing.
- Admin website content management is represented as a dashboard section placeholder; a CMS/content table can be added next.
- `npm audit --omit=dev` reports remaining framework-transitive advisories. npm marks the fixes as breaking upgrades to newer Next/Nest lines; this registry currently points to `next@16.2.6` as a fix even though that version is not available here.
