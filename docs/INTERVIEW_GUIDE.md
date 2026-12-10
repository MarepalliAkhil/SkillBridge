# SkillBridge - Interview Guide

Purpose: help you explain the project in your own words. Everything here describes what the code actually does
(file and function names are real). Read the code next to this guide, run the app, and be ready to open any file
mentioned and walk through it. Section 5 lists what is *not* built, so you never claim more than exists.

At the time of writing there are 95 automated backend tests (`cd backend && npm test`); re-run them before you
quote a number.

---

## 1. The product in 30 seconds

SkillBridge is a two-sided service marketplace. **Providers** publish services (web development, design, video,
photography, marketing, writing, UI/UX). **Customers** search, send a request, and follow it through a lifecycle.
When a request is completed the customer can leave one review, which updates the service's average rating.
**Admins** manage categories and moderate users, services and reviews.

Stack: React (Next.js App Router) -> Express 5 REST API -> MongoDB (Mongoose). Deployed as Vercel -> Render -> Atlas.

```
Browser -> Next.js pages (React) -> /api/* rewrite -> Express -> Mongoose -> MongoDB
```

---

## 2. Module-by-module explanation (plain language)

### Backend (`backend/src`)
| Folder / file | What it does |
|---|---|
| `server.js` | Entry point: validates env, connects to MongoDB, starts listening, shuts down cleanly on SIGTERM. |
| `app.js` | Builds the Express app and the middleware pipeline: `helmet` (security headers), `cors` allowlist, `express.json` (10kb limit), `cookie-parser`, `morgan` logging, a global rate limit, `/health`, `/api/v1` routes, then `notFound` and `errorHandler`. Kept separate from `server.js` so tests can import the app without a database. |
| `config/env.js` | Reads environment variables once. `validateEnv()` fails fast if `MONGODB_URI` or `JWT_SECRET` is missing. |
| `config/db.js` | `connectDB`, `disconnectDB`, and `getDbState` (used by the health endpoint). |
| `models/` | Mongoose schemas: `User`, `Category`, `Service`, `Request`, `Review`. They hold field rules, defaults, enums and indexes. |
| `validators/` | Zod schemas for every endpoint's `body`, `query` and `params`. |
| `middleware/validate.js` | Runs a Zod schema, returns a 400 with details, otherwise stores clean data on `req.validated`. |
| `middleware/auth.js` | `protect` (must be logged in), `optionalAuth` (log in if possible), `restrictTo(...roles)` (role check). |
| `middleware/rateLimiters.js` | `authLimiter`: 20 attempts per 15 minutes on login and register. |
| `middleware/errorHandler.js`, `notFound.js`, `utils/AppError.js` | One place that turns every error into `{ success:false, message, details? }`. |
| `routes/` | Maps URLs to controllers and attaches guards (`protect`, `restrictTo`, `validate`). |
| `controllers/` | The HTTP layer: read validated input, do the work, send JSON. |
| `services/auth.service.js` | `register` and `login` logic (hashing, lookups, error rules). |
| `services/review.service.js` | `recalcServiceRating`: recomputes a service's average rating and review count. |
| `utils/requestStatus.js` | The request lifecycle as data: which role may move a request from which status to which. |
| `utils/jwt.js` | Signing/verifying the token and setting/clearing the auth cookie. |
| `utils/helpers.js`, `utils/slugify.js` | `escapeRegex`, `idOf`, `paginate`, `pageMeta`; slug generation for categories. |
| `scripts/seed.js`, `scripts/seedDemo.js` | Create the admin + default categories; optional demo data. Both are safe to re-run. |

### Frontend (`frontend`)
| Folder / file | What it does |
|---|---|
| `app/` | Pages (file-based routing). Public: `page.js`, `services/`, `services/[id]/`, `login/`, `register/`, `status/`. Customer: `customer/requests/`. Provider: `provider/services/...`, `provider/requests/`. Shared: `requests/[id]/`, `profile/`. Admin: `admin/...`. |
| `app/customer/layout.js`, `provider/layout.js`, `admin/layout.js` | Wrap their pages in `RequireRole` so each area is limited to its role. |
| `components/AuthProvider.js` | React context holding the logged-in user. Calls `/auth/me` on load; exposes `login`, `register`, `logout`. |
| `components/RequireRole.js` | Client-side route guard: redirects to `/login?next=...` when logged out; shows "no access" for the wrong role. |
| `components/ui.js` | Shared UI pieces: `Button`, `Alert`, `FormError`, `Field`, `Card`, `EmptyState`, `Spinner`, `Pagination`, `StatusBadge`, `Stars`, `DataState`. |
| `components/ServicesBrowser.js` | Search and filters. Filters live in the URL query string; changing them refetches. |
| `components/RequestList.js`, `RequestForm.js`, `ReviewForm.js`, `ServiceForm.js`, `ServiceCard.js`, `Navbar.js`, `AdminTable.js` | Reusable feature components. |
| `lib/api.js` | `api()` wrapper around `fetch`: base path `/api/v1`, `credentials: 'include'`, turns error responses into an `ApiError`. |
| `lib/useFetch.js` | Hook that GETs a path and tracks `loading`, `error`, `data`, with `reload()`. |
| `lib/format.js` | Price/date formatting, status labels, button labels. |
| `next.config.mjs` | The rewrite that forwards `/api/*` to the Express server (`API_PROXY_TARGET`). |

---

## 3. Trace: register -> login -> create service -> request -> accept -> complete -> review

### Step 1 - Register
1. `app/register/page.js` submits the form and calls `register()` from `components/AuthProvider.js`.
2. `lib/api.js` `api('/auth/register', { method:'POST', body })` sends `POST /api/v1/auth/register` to its own origin.
3. `next.config.mjs` rewrites `/api/*` to the Express server.
4. In Express (`app.js`) the request passes `helmet`, `cors`, `express.json`, `cookieParser`, the global rate limit.
5. `routes/auth.routes.js`: `authLimiter` -> `validate(v.register)` (`validators/auth.validators.js`). Zod trims and
   lowercases the email, enforces the password rule, and only accepts `role` of `customer` or `provider`. Unknown
   fields are dropped.
6. `controllers/auth.controller.js` `register` calls `services/auth.service.js` `register`: look up the email
   (409 if taken), `bcrypt.hash(password, 10)`, `User.create(...)`.
7. The controller signs a JWT (`utils/jwt.js` `signToken`, payload `{ sub: userId }`) and sets it as the `token` cookie
   (`setAuthCookie`: `httpOnly`, `sameSite: 'lax'`, `secure` in production, 7 days). It returns 201 with the user;
   `User`'s `toJSON` removes `passwordHash`.
8. `AuthProvider` stores the user; the page redirects with `homeFor(role)`.

### Step 2 - Login (later visit)
`POST /auth/login` -> `validate(v.login)` -> `auth.service.login`: `User.findOne({ email }).select('+passwordHash')`
(the hash is `select: false` by default), `bcrypt.compare` (against a dummy hash if the email is unknown so timing
does not reveal which emails exist), the same 401 message for "no such user" and "wrong password", 403 if the
account is deactivated. Then the cookie is set exactly as above.

On every later request the browser sends the cookie automatically. `middleware/auth.js` `protect` -> `loadUser`:
read `req.cookies.token`, `verifyToken`, `User.findById(payload.sub)`, reject if missing or `isActive` is false,
then set `req.user`.

### Step 3 - Provider creates a service
`app/provider/services/new/page.js` -> `components/ServiceForm.js` (loads categories with `useFetch('/categories')`)
-> `POST /api/v1/services`. `routes/service.routes.js`: `protect` -> `restrictTo('provider')` -> `validate(v.create)`
(price must be a number >= 0, category must look like an ObjectId, image must be an http(s) URL). In
`controllers/service.controller.js` `create`: `assertActiveCategory` (400 if the category is missing or inactive),
then `Service.create({ ...validated, provider: req.user._id })`. The provider id always comes from the session, never
from the request body. The service appears in `GET /services` because the list query filters `isActive: true`.

### Step 4 - Customer finds it and sends a request
`GET /services` (`service.controller.list`) builds a MongoDB filter from the query: `q` becomes an escaped,
case-insensitive regex on title/description; category, location, min/max price are added; sort comes from a lookup
table; results are paginated (`paginate`, `pageMeta`) and `populate`d with provider name/bio/location and category.
On `app/services/[id]/page.js` a logged-in customer sees `components/RequestForm.js` -> `POST /api/v1/requests`.
`routes/request.routes.js` applies `protect` to the whole router, then `restrictTo('customer')` and
`validate(v.create)`. `controllers/request.controller.js` `create`:
1. `Service.findById` - 404 if missing or inactive.
2. `Request.exists({ service, customer, status: { $in: OPEN_STATUSES } })` - 409 if the customer already has an open request for it.
3. `Request.create` with the customer from the session, the provider copied from the service, a `serviceSnapshot`
   (title, price, unit at that moment), the message, and `statusHistory: [{ status: 'pending', changedBy: customer }]`.

### Step 5 - Provider accepts
The provider opens the request (`app/requests/[id]/page.js`, which calls `GET /requests/:id`). `request.controller.getOne`
decides which side the user is (`sideOf`) and returns `allowedActions` from `allowedTransitions(side, status)`, so the
UI only shows buttons that are valid. Clicking "Accept" sends `PATCH /requests/:id/status` with `{ status: 'accepted' }`.
`updateStatus`:
1. Admins get 403; non-participants get 403.
2. `canTransition(side, current, next)` from `utils/requestStatus.js` - otherwise 409.
3. `Request.findOneAndUpdate({ _id, status: <status we just read> }, { $set: { status }, $push: { statusHistory } }, { new: true })`.
   If another update got there first, the filter matches nothing, the result is `null`, and the API answers 409 "just updated".

### Step 6 - Start work and complete
Same endpoint twice more: `accepted -> in_progress` and `in_progress -> completed`, both only by the provider. Each
change is appended to `statusHistory`, which the page renders as the timeline.

### Step 7 - Customer reviews
`components/ReviewForm.js` is shown only when the user is the request's customer, the status is `completed` and
`reviewed` is false. `POST /requests/:id/review` -> `controllers/review.controller.js` `create`:
1. Request not found or not yours -> 404; not `completed` -> 409; already `reviewed` -> 409.
2. `Review.create(...)`. The unique index on `Review.request` guarantees one review per request even if two submissions
   race; a duplicate-key error (code 11000) is converted to a 409.
3. `Request.updateOne({ _id }, { reviewed: true })`.
4. `services/review.service.js` `recalcServiceRating`: an aggregation (`$avg`, `$sum`) over the service's reviews, the
   average rounded to one decimal, written to `Service.avgRating` and `reviewCount`.
The service page then shows the new rating (`ServiceCard`/`Stars`) and the review list (`GET /services/:id/reviews`).

---

## 4. Likely interview questions and short answers

### Architecture and deployment
1. **Why Next.js plus a separate Express API?** The brief asked for MERN, so Express is the API layer. Keeping the API
   separate lets it be deployed, tested and scaled on its own (Render) while Next.js provides React pages (Vercel).
2. **Is the frontend "React"?** Yes. Next.js is a React framework; every page and component is React (hooks, context,
   components). I used the App Router; most pages are client components because they fetch data in the browser.
3. **Why proxy `/api` through Next.js (`rewrites`) instead of calling Render directly?** The browser then only talks to
   one origin, so the auth cookie is first-party (no third-party-cookie or `SameSite=None` problems) and the browser
   needs no cross-origin setup. Trade-offs: one extra hop, and `API_PROXY_TARGET` is read when the config is built, so
   changing it means redeploying the frontend.
4. **If it is same-origin, why does CORS matter?** The browser still sends an `Origin` header on POST/PATCH, and the proxy
   forwards it. `app.js` only accepts origins listed in `CLIENT_ORIGIN`, so that variable on Render must contain the
   Vercel URL. Unknown origins get a clean 403 (`AppError`), tested in `tests/cors.test.js`.
5. **What are the free-tier limitations?** Render free instances sleep when idle, so the first request is slow; Atlas M0 has
   limited storage; Render's IP changes, so Atlas network access is opened to all IPs.

### Authentication and security
6. **Why a JWT in an httpOnly cookie instead of localStorage?** JavaScript cannot read an httpOnly cookie, so an XSS bug
   cannot steal the token; localStorage tokens can be read by any script on the page. The cookie is also sent
   automatically, so the frontend never handles the token.
7. **How is CSRF handled?** The cookie is `SameSite=Lax`, so browsers do not attach it to cross-site POST/PATCH/DELETE
   requests; the API also rejects unknown `Origin`s via CORS, and no state-changing endpoint uses GET. There is no
   separate CSRF token.
8. **How are passwords stored?** `bcryptjs` with 10 salt rounds (`SALT_ROUNDS` in `auth.service.js`); the hash includes a
   per-password salt. Passwords are capped at 72 characters because bcrypt ignores bytes beyond that.
9. **Why the same error for wrong email and wrong password?** To avoid revealing which emails are registered. For the same
   reason `login` compares against a dummy hash when the user does not exist, so the response time is similar.
10. **What is the difference between authentication, role checks and ownership checks?** `protect` proves who you are;
    `restrictTo` checks your role (a customer cannot hit provider routes); ownership checks live in controllers (a
    provider can only edit their own service; only the request's two participants can read or change it).
11. **What happens on logout, and can a stolen token be revoked?** Logout clears the cookie. The JWT itself is stateless and
    stays valid until it expires, but `loadUser` checks the user in the database on every request, so deactivating
    an account takes effect immediately. A real revocation list or refresh tokens would be the next step.
12. **How do you stop someone registering as admin or editing someone else's data?** Zod only allows `customer` or
    `provider` as the role and strips unknown fields (`validate.js`), so `role` or `provider` in the body is ignored.
    The provider and customer ids always come from `req.user`.
13. **How is NoSQL injection prevented?** Zod enforces types: an email must be a *string*, so a body like
    `{"email": {"$gt": ""}}` fails validation before it reaches a query. Search text is passed through `escapeRegex`
    before being used in a regular expression.
14. **What do `helmet` and the rate limiters do?** `helmet` sets security headers. There is a global limit (300 requests per
    15 minutes per IP) and a stricter one (20 per 15 minutes) on login/register. `trust proxy` is set to 1 so the IP
    behind Render/Vercel is the real client's. The counters live in memory, so they are per server instance.

### Data and API design
15. **Why Zod, and why also Mongoose validation?** Zod defines the API contract: it validates and cleans input (trim,
    lowercase, type coercion for query strings, unknown fields removed) and gives friendly 400 messages. Mongoose
    validation is the last line of defence at the data layer and also protects code paths that do not go through the
    API, like the seed scripts. `errorHandler.js` maps Mongoose `ValidationError`, `CastError` and duplicate keys to
    proper status codes.
16. **Explain the request state machine.** `utils/requestStatus.js` stores allowed transitions per role as plain data:
    the provider can go pending -> accepted/rejected, accepted -> in_progress, in_progress -> completed; the customer can
    cancel from pending or accepted. Controllers only call `canTransition(role, from, to)`, so the rules are in one
    place and tested exhaustively in `tests/requestStatus.test.js`.
17. **What is the atomic update and why is it needed?** Reading the status and then saving is a race: two people could
    both read `pending` and both succeed. `findOneAndUpdate({ _id, status: current }, ...)` makes the database apply the
    change only if the status is still what we read. A losing request matches nothing and gets a 409.
18. **Why `statusHistory` and `serviceSnapshot`?** The history is the audit trail and the tracking timeline. The snapshot
    copies the title/price at request time so the request still shows what was agreed if the provider later edits or
    deactivates the service.
19. **How do you ensure one review per request?** A unique index on `Review.request` (plus a friendly pre-check and
    handling of the duplicate-key error). Only the request's customer, only when `completed`.
20. **Why store `avgRating` and `reviewCount` on the service?** So listing and sorting by rating needs no aggregation per
    page view. The cost is keeping them in sync: `recalcServiceRating` recomputes them from the reviews whenever a
    review is created or an admin deletes one.
21. **Which indexes exist and why?** Unique: user email, category name and slug, review request. Others: `Service.provider`,
    `Service{category,isActive}`, `Service{isActive,createdAt}` (browsing), `Review.service` (review lists),
    `Request{customer,createdAt}` and `Request{provider,status,createdAt}` (the two request lists), and
    `Request{service,customer,status}` (duplicate check). Note: the text search uses a regex, which cannot use an index.
22. **How does search work, and what are its limits?** Case-insensitive regex on title and description with escaped user
    input. It supports partial words and is simple, but it scans documents. At scale I would use a MongoDB text index or
    Atlas Search.
23. **What does `populate` do, and why restrict its fields?** It replaces a stored ObjectId with fields from the referenced
    document using an extra query per path (not one per row). Public service endpoints populate only the provider's name,
    bio and location, so the phone number is never exposed publicly; it only appears in the request detail for participants.
24. **How is pagination done?** `page` and `limit` (max 50) are validated; the controller uses `skip`/`limit` and returns
    `pagination: { page, limit, total, pages }`. `skip` gets slower on very deep pages; cursor pagination would fix that.
25. **How does error handling work?** Code throws `AppError(message, status)`. Express 5 forwards errors thrown in async
    handlers automatically, so controllers have no try/catch boilerplate. `errorHandler.js` formats everything as
    `{ success:false, message, details? }`, hides internals in production and includes a stack trace only outside production.

### Frontend
26. **How does the frontend know who is logged in, and is `RequireRole` real security?** `AuthProvider` calls `/auth/me` on load
    (the cookie is sent automatically) and keeps the user in context. `RequireRole` only improves the experience
    (redirects and hides pages); the real enforcement is on the API, which returns 401/403 regardless of the UI.
27. **How do you handle loading, empty and error states?** `lib/useFetch.js` returns `loading`, `error` and `data`;
    `components/ui.js` `DataState` renders a spinner or an error with a retry button, and pages show `EmptyState` when a
    list is empty. API validation errors arrive as `ApiError.details` and are shown by `FormError`.

### Testing and operations
28. **How did you test without a database?** The tests use Node's built-in runner and `mock.method` to replace Mongoose model
    functions, so the real routes, middleware, validators, cookies and business rules run against fake data. For example
    the atomic-update test checks the exact filter passed to `findOneAndUpdate`. The demo-seed tests use an in-memory
    store to prove the seed is idempotent. **What this does not prove** is real MongoDB behaviour (indexes, the
    aggregation, the atomic update). That is what `tests/integration.flow.test.js` is for: it runs the whole journey
    against a real database when `TEST_MONGODB_URI` is set.
29. **What does the health endpoint do?** `GET /api/v1/health` (and `/health`) reports API status and the database connection
    state. It returns 200 with `degraded` when the database is down, so a brief outage does not make the host restart
    the service. `/status` in the frontend shows it.
30. **Why are the seed scripts idempotent?** Each record is looked up by a natural key (email, provider + title, ...) before
    it is created, so running them twice never duplicates data. `seedDemo.js` also refuses to run when
    `NODE_ENV=production`.

---

## 5. Be upfront about what is NOT built
- No payments, real-time chat, notifications, email verification, password reset or image uploads (a service has an image URL only).
- No public provider profile page and no "report a listing" feature.
- Reactivating a provider does not automatically re-list their services; the provider re-activates them.
- A review deleted by an admin cannot be re-submitted for that request (`reviewed` stays true).
- The "duplicate open request" check is a lookup followed by a create (see improvement 1).
- UI behaviour is verified by manual checklist (`docs/TESTING.md`), not by automated browser tests.

---

## 6. Five improvements I would make next
1. **Make the duplicate-request rule atomic.** Today `Request.exists` then `Request.create` can let two simultaneous clicks
   both pass. A partial unique index on `{ service, customer }` limited to the open statuses would make MongoDB enforce it.
2. **Make review creation and rating update one unit.** Creating the review, setting `reviewed`, and recalculating the
   rating are separate writes; a crash in between leaves them out of sync (the next recalculation repairs the rating).
   A MongoDB transaction (Atlas supports them) or an `$inc`-based update would remove that window.
3. **Harden authentication.** Short-lived access tokens with a refresh token or a token-version field for real revocation,
   email verification, password reset and account lockout, and a shared rate-limit store (such as Redis) so limits
   hold across multiple server instances.
4. **Better search and pagination.** A MongoDB text index or Atlas Search for relevance and speed, and cursor-based
   pagination for deep result sets.
5. **Automated end-to-end and CI testing.** Run the real-database integration test and a Playwright browser test of the
   main flow in GitHub Actions on every push, so regressions in the UI and in real queries are caught automatically.
