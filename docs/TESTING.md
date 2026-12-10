# Testing Guide

## Automated tests (backend)
```powershell
cd backend
npm test
```
**95 automated tests** run using Node's built-in test runner. **No database required**: Mongoose models are stubbed so the real routes,
middleware, validation, JWT/cookie handling and business rules run against fake data.

**Test files** (in `backend/tests/`):
- `admin.routes.test.js` — admin routes: auth/authorization, stats, user/service/review moderation
- `auth.routes.test.js` — auth routes: register/login/logout/me, cookie flags, deactivated users
- `auth.validators.test.js` — Zod validation for registration input
- `cors.test.js` — CORS allow/deny policy
- `health.test.js` — health endpoints and error handling
- `request.routes.test.js` — request creation, lifecycle transitions, duplicates
- `requestStatus.test.js` — status state machine (exhaustive transition checks)
- `review.test.js` — review creation, rating bounds, aggregation, completed-only rule
- `seedDemo.test.js` — demo seed data integrity and idempotency
- `service.routes.test.js` — service CRUD, search filters, ownership, visibility
- `service.validators.test.js` — Zod validation for service input
- `user.model.test.js` — User model defaults and validation
- `utils.test.js` — utility functions (slugify, pagination, regex escaping)
- `integration.flow.test.js` — end-to-end flow against a real MongoDB (skipped by default)

They cover:
- Auth: register/login/logout/me, password rules, no admin self-registration, cookie flags, deactivated users, RBAC
- Services: search filter construction (incl. regex escaping), pagination, ownership checks, mass-assignment protection,
  deactivated-service visibility, provider phone not exposed publicly
- Requests: the full status state machine (exhaustive), atomic update guard, participant checks, duplicate prevention
- Reviews: completed-only, once-per-request, duplicate-key race, rating aggregation maths
- Admin: authorisation on every route, stats aggregation, user/service/review moderation
- CORS allow/deny, health endpoint, central error handler

### Integration test (real database, optional)
`tests/integration.flow.test.js` runs the whole journey (register -> create service -> request -> accept -> complete ->
review -> admin moderation) against a real MongoDB. It is skipped unless you provide a database:
```powershell
$env:TEST_MONGODB_URI = "mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/skillbridge_test"
npm test
```
It creates uniquely named records and deletes only those afterwards. Use a test database, not production.

## Frontend
`npm run build` in `frontend/` compiles every page and fails on errors. UI behaviour is verified manually (below).

## Manual test checklist (browser)
Prerequisites: backend and frontend running, `npm run seed` done.

**Public**
- [ ] `/status` shows API ok, Database connected
- [ ] Home page lists categories; search box goes to `/services?q=...`
- [ ] `/services` shows an empty state when there are no services; filters and pagination work once there are

**Customer + Provider flow**
- [ ] Register a provider; you land on "Incoming requests" (empty state)
- [ ] Profile: add bio, location, phone and save
- [ ] Create a service (try invalid input: price -1, 2-letter title - errors are shown)
- [ ] Register a customer (second browser/incognito); find the service via search and category filter
- [ ] Send a request; sending a second one for the same service is refused
- [ ] Provider: open the request, Accept -> Start work -> Mark as completed (buttons change at each step)
- [ ] Customer: sees status history; leaves a 5-star review; the service page shows the rating
- [ ] Customer cannot review twice; provider phone is NOT visible on the public service page

**Access control**
- [ ] Logged out: `/admin`, `/provider/services`, `/customer/requests` redirect to login
- [ ] Customer visiting `/admin` or `/provider/services` sees "You do not have access"

**Admin**
- [ ] Log in with the seeded admin: stats match what you created
- [ ] Add / deactivate / delete a category (deleting one in use is refused)
- [ ] Hide a service: it disappears from the public list
- [ ] Delete the review: the service rating resets
- [ ] Deactivate the provider: they cannot log in and their services disappear

**Responsive**
- [ ] Narrow the window to phone width: the menu collapses, lists and forms remain usable
