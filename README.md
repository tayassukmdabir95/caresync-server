# CareSync API

Express and MongoDB Atlas backend for an educational telehealth booking platform. JWT sessions, role checks, verified specialist applications, compound search, atomic slot reservations, SSLCommerz sandbox payments, consultation records, PDF receipts, saved specialists, feedback, aggregation analytics and Gemini department guidance.

Client: https://github.com/tayassukmdabir95/caresync-client

Live API: **add your verified Render HTTPS URL before submission**.

## Run locally
Use Node 24. Copy .env.example to .env, populate MongoDB Atlas and JWT credentials (at least 32 random characters), and use a separate demo database with fictional data. Never commit .env.
```sh
npm ci
node scripts/setup.mjs
node scripts/seed.mjs
npm run dev
npm test
```
Submission demo admin: admin@caresync.com. On the isolated demo database, set SUBMISSION_ADMIN_PASSWORD in the local .env, run node scripts/set-demo-admin.mjs --demo-only, then remove that variable. This signs out existing demo admin sessions. The operator@example.test and patient@example.test accounts retain their original passwords. Use fictional data only.

Target site: https://caresync-health.vercel.app

Server repository: https://github.com/tayassukmdabir95/caresync-server

## Main API routes
All paths below are under /api.
| Method | Path | Access |
|---|---|---|
| GET | /health, /health/db | Public |
| POST | /auth/register, /auth/login | Public |
| GET | /auth/google, /auth/google/callback | OAuth |
| GET/POST | /auth/me, /auth/logout | Session (GET me, POST logout) |
| GET | /doctors, /doctors/:id, /doctors/:id/slots, /doctors/:id/reviews | Public |
| GET | /departments, /clinics | Public |
| GET/PATCH | /users/me | Session |
| GET/POST/PATCH/DELETE | /slots, /slots/:id | Operator |
| GET/POST | /appointments, /appointments/:id, /appointments/:id/cancel | Patient booking and authorized records |
| POST/GET | /payments/initiate, /payments/status/:tranId | Patient |
| GET | /payments, /payments/:id/invoice/pdf | Patient owner |
| POST | /payments/callback/success, fail, cancel, ipn | Gateway; verify provider response |
| GET/PATCH | /consultations | Assigned operator or patient owner, as appropriate |
| GET | /favorites, /reviews/appointments/:id | Patient |
| POST | /assistant/chat | Patient, consent + question |
| GET | /analytics/operator | Operator, session doctor ID |
| GET | /admin/analytics, /admin/transactions, /admin/appointments, /appointments/:id, /appointments/:id/cancel | Admin |
| GET/POST/PATCH | /admin/departments, /admin/clinics | Admin |
| GET/PATCH | /admin/tickets, /admin/doctors, /admin/users | Admin |
| POST | /support/tickets, /support/tickets/track | Public |

See individual routers for exact methods and parameters. API responses use no-store caching. Provider credentials stay on the backend.

## Deployment
Render: create a Web Service from the server repo; Node 24, build npm ci, start npm start. Add Atlas network access for the service's documented outbound addresses, or use a narrowly scoped test network rule; avoid opening the database to everyone. Configure environment variables using .env.example. NODE_ENV=production, CLIENT_URL=exact Vercel production origin without slash, API_BASE_URL=Render HTTPS origin without slash, GOOGLE_CALLBACK_ORIGIN=Vercel HTTPS origin without slash, TRUST_PROXY_HOPS=1 if directly behind Render's proxy. Use the Vercel /api/auth/google/callback URL in Google Cloud OAuth authorized redirect URIs. SSLCommerz sandbox callbacks go to the Render origin. See frontend deployment instructions for same-origin proxy. Verify /api/health and /api/health/db. Seed only a dedicated fictional demo database before deployment and never expose database credentials.

## Tests
npm test runs unit and API boundary tests without a database. With a dedicated CareSync development database and a replica set (Atlas), run scripts/check-auth.mjs, check-booking.mjs and check-records.mjs. These tests make temporary fictional records and clean them up, and simulate gateway responses; real sandbox callback verification is separate. Do not run these on real data.

Gemini receives only user-submitted educational questions and directory department names; no clinical records are sent. The assistant offers directory navigation, not diagnosis or treatment. Payments are sandbox only. PDF files use built-in Latin fonts. This is not a real medical service.
