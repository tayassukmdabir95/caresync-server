# CareSync | Express API

The CareSync backend manages specialist verification, availability, appointment reservations, sandbox payments and private consultation records. It supplies role-specific dashboards with MongoDB aggregation results and matches patient questions to departments through Gemini.

**[Deployed API](https://caresync-server-znsq.onrender.com/)** · [Database health](https://caresync-server-znsq.onrender.com/api/health/db)

[Live site](https://caresync-abir95.vercel.app/) · [Sign in](https://caresync-abir95.vercel.app/login) · [API health](https://caresync-server-znsq.onrender.com/api/health) · [Client repository](https://github.com/tayassukmdabir95/caresync-client) · [Server repository](https://github.com/tayassukmdabir95/caresync-server)

## Demo accounts

| Role | Email | Password | Where to start |
| --- | --- | --- | --- |
| Admin | `admin@caresync.com` | `Admin@1234` | [Platform overview](https://caresync-abir95.vercel.app/dashboard/admin) |
| Doctor / Operator | `operator@example.test` | `Operator@1234` | [Schedule](https://caresync-abir95.vercel.app/dashboard/operator/slots) |
| Patient | `patient@example.test` | `Patient@1234` | [Appointments](https://caresync-abir95.vercel.app/dashboard/patient/appointments) |

These shared accounts are for an educational sandbox. Use fictional records, sample documents and sandbox payments only. Do not enter personal medical information, link a personal Google account to a shared login, or reuse these passwords elsewhere.

## Run locally

Use Node.js 24, npm and MongoDB Atlas or a MongoDB replica set supporting transactions. Work with an isolated demo database.

```bash
git clone https://github.com/tayassukmdabir95/caresync-server.git
cd caresync-server
npm ci
node scripts/setup.mjs
```

The setup script creates a local `.env` from `.env.example` and generates random values for the JWT secret and seed password. It preserves existing files. Set `MONGODB_URI` to your test connection string, allow your IP in Atlas and confirm the following local settings.

```dotenv
DB_NAME=caresync
PORT=5000
CLIENT_URL=http://localhost:3000
API_BASE_URL=http://localhost:5000
SSLCOMMERZ_SANDBOX=true
```

Keep `JWT_SECRET` at least 32 characters and `DEMO_PASSWORD` at least 12 characters. Keep all secrets out of Git. For a fresh assignment database run the following commands locally.

```bash
node scripts/seed.mjs
node scripts/seed-directory.mjs
node scripts/check-demo-access.mjs --set-demo-passwords
node scripts/check-demo-access.mjs
npm run dev
```

The seed creates missing accounts, six departments and two clinics. The directory seed adds fictional specialist listings. The password command sets the public passwords above only on matching active seeded demo accounts and revokes sessions for changed accounts. Omit that command to keep private seed passwords. Never run it on a database with real users. A newly seeded operator must submit an application and receive admin approval before publishing slots.

Check [API health](http://localhost:5000/api/health) and [database health](http://localhost:5000/api/health/db). Then start the [Next.js client](https://github.com/tayassukmdabir95/caresync-client#run-locally) in a second terminal.

## Integrations

| Feature | Server configuration |
| --- | --- |
| Google OAuth | Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Register `http://localhost:5000/api/auth/google/callback` for direct local access. Leave `GOOGLE_CALLBACK_ORIGIN` empty locally unless using the frontend proxy. |
| Avatar upload | Set `IMGBB_API_KEY`. Credential documents have a separate admin-only download route. |
| SSLCommerz | Use sandbox `SSLCOMMERZ_STORE_ID` and `SSLCOMMERZ_STORE_PASSWORD`. Gateway notifications need a reachable HTTPS API origin. |
| Gemini | Set `GEMINI_API_KEY` and a `GEMINI_MODEL` available to your project with structured generateContent support. Only the question and department list go to the provider. |

## Design and key features

- **Access control.** Express routers use JWTs in HTTP-only cookies, revocable MongoDB sessions, role checks and record ownership checks. Invalid sessions receive 401 and forbidden roles receive 403. Passwords use salted scrypt hashes.
- **Specialist discovery.** Public queries return active, approved, verified profiles. Combine department, city, fee bounds and text search with sorting, `.skip()` and `.limit()`.
- **Booking integrity.** Slot creation checks time overlaps and reads doctor details from the authenticated account. A transaction reserves an available slot for up to 20 minutes. Conflicting requests receive 409. Cancellation and expiry release pending holds.
- **Payments.** The server validates the gateway reference, amount, currency and risk before confirming a booking. Duplicate confirmations are handled transactionally. Late or risky payments can be flagged for review.
- **Visit records.** Assigned operators control attendance, progress, notes and specialist-entered prescriptions. Patients can download their own receipts and shared summaries. Private notes stay out of patient responses.
- **Analytics.** Operator metrics use MongoDB `$match`, `$group` and `$project` for revenue, monthly paid appointments and average ratings. Admin metrics include active appointments, top specialties and payment reviews.

## Selected routes

All routes use the `/api` prefix. See `src/routes/index.js` for access rules and `src/modules` for routers, controllers and services.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | Account and session lifecycle |
| GET | `/auth/me` | Current session |
| GET | `/doctors`, `/doctors/:id/slots`, `/departments`, `/clinics` | Public directory |
| POST | `/doctors/application` | Operator verification request |
| GET, POST | `/slots` | Operator schedule |
| PATCH, DELETE | `/slots/:id` | Change an available slot |
| GET, POST | `/appointments` | Patient records and reservations |
| PATCH | `/appointments/:id/cancel` | Cancel a pending booking |
| POST | `/payments/initiate`, `/payments/callback/:kind` | Checkout and gateway callbacks |
| GET | `/payments/status/:tranId`, `/payments/:id/invoice/pdf` | Payment status and receipt |
| GET | `/consultations/queue`, `/consultations/:id/pdf` | Operator queue and authorized summary |
| GET | `/analytics/operator` | Operator earnings and feedback |
| GET | `/admin/analytics`, `/admin/transactions`, `/admin/appointments` | Admin reporting |
| POST | `/assistant/chat` | Patient department guidance with consent |
| POST | `/support/tickets`, `/support/tickets/track` | Submit and track support requests |

[Example filtered request](https://caresync-server-znsq.onrender.com/api/doctors?department=Cardiology&city=Dhaka&minFee=100&maxFee=1500&sort=fee-asc&page=1&limit=6)

## Testing and deployment

Run `npm test` for API and validation tests. The following checks create temporary records in a dedicated local development database. Payment checks simulate gateway responses.

```bash
node scripts/check-auth.mjs
node scripts/check-onboarding.mjs
node scripts/check-booking.mjs
node scripts/check-records.mjs
```

Render uses `npm ci` and `npm start`. Configure `NODE_ENV=production`, the database and integration secrets, and the following origins.

```dotenv
CLIENT_URL=https://caresync-abir95.vercel.app
GOOGLE_CALLBACK_ORIGIN=https://caresync-abir95.vercel.app
API_BASE_URL=https://caresync-server-znsq.onrender.com
```

Register `https://caresync-abir95.vercel.app/api/auth/google/callback` in Google OAuth. The payment gateway posts to the Render origin under `/api/payments/callback/` with `success`, `fail`, `cancel` or `ipn`. Set `TRUST_PROXY_HOPS=1` only for a trusted one-hop proxy configuration. Restrict Atlas access to the networks used by the service and authorized developers. Do not deploy seed passwords.

This educational application uses sandbox payments, external meeting links and non-diagnostic directory guidance. It is unsuitable for real medical records or clinical decisions.
