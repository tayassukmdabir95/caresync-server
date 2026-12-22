# CareSync server

JavaScript API starter for CareSync, organized as Express routers, controllers and services with the MongoDB driver. It has a live health endpoint, configured CORS, basic token middleware, error handling and a test suite.

## Local development

Use Node.js 24. Run `npm ci` then `npm run dev` in this folder. The default port is 5000. Run `npm test` to exercise the starter without database access. The production command is `npm start`.

GET http://localhost:5000/api/health checks the Express process only. Atlas is optional at this stage. Copy .env.example to .env when ready. The connector uses MONGODB_URI and DB_NAME. Keep tokens and keys out of Git.

## Structure and behavior

- src/app.js configures Express. src/server.js starts the listener and handles shutdown.
- src/config contains environment parsing and a shared optional database connection.
- src/routes/index.js mounts each module under /api. Within src/modules use routes for HTTP methods, controllers for request and response handling, and services for business logic.
- Known unfinished modules respond with 501. Unauthenticated requests to private groups get 401. Valid tokens with a forbidden role get 403. Token issuance, account checks and data ownership checks are planned. The demo tests use a temporary secret only inside the test process.
- Before accepting payment callbacks, add explicit gateway endpoints outside patient-only middleware. Validate with the provider and reconcile the exact transaction, booking, amount and currency on the server. A browser redirect cannot confirm a payment.

## Submission checklist

Document completed APIs, environment variable names, the deployed URL and demo access for patient, operator and admin. Use isolated sample accounts and fictional data. Verify permissions and deployed origins before sharing the project.
