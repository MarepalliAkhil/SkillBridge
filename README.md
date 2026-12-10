# SkillBridge - Skill & Service Marketplace

SkillBridge connects **customers** who need a service with **providers** who offer it (web development, graphic
design, video editing, photography, digital marketing, content writing, UI/UX design). Customers browse and search
listings, send requests, track them through a defined lifecycle and review completed work. Providers manage their
listings and respond to requests. Administrators moderate users, services, categories and reviews.

Deliberately simple and rules-based: no AI/ML, no payments, no real-time chat, no file uploads.

## Live demo
- **App (Vercel):** https://skill-bridge-two-blue.vercel.app
- **API (Render):** https://skillbridge-api-rdmz.onrender.com (health check: `/api/v1/health`)
- Demo accounts (seeded with `npm run seed:demo`): customer `karan.mehta@skillbridge-demo.example`, provider
  `priya.sharma@skillbridge-demo.example`. The demo password is shared in the submission email, not in this repository.
- The API runs on Render's free tier and sleeps when idle, so the **first request after a pause can take up to a minute**.

## Features
- Registration and login for customers and providers (admin accounts are seeded, never self-registered)
- Role-based access control enforced on the API (and mirrored in the UI)
- Service listings with category, price, location; public search, filters, sorting, pagination
- Service requests with a validated lifecycle: `pending -> accepted -> in_progress -> completed` (plus reject / cancel)
  and a full status history
- Reviews (one per completed request) with automatic average rating per service
- Admin dashboard: statistics, user activation, service and review moderation, category management
- Centralised error handling, input validation, security headers, rate limiting; loading, empty and error states in the UI

## Tech stack
| Layer | Technology | Hosting (free tier) |
|---|---|---|
| Frontend | Next.js 16 (App Router, JavaScript), Tailwind CSS 4 | Vercel |
| Backend | Node.js 20+, Express 5, JavaScript, Zod validation | Render |
| Database | MongoDB with Mongoose 9 | MongoDB Atlas (M0) |

## Project structure
```
SkillBridge/
├── backend/
│   ├── src/
│   │   ├── config/        env + database connection
│   │   ├── models/        User, Category, Service, Request, Review
│   │   ├── routes/        URL -> controller wiring (+ role guards)
│   │   ├── controllers/   HTTP layer: read validated input, call logic, send response
│   │   ├── services/      business logic shared by controllers (auth, rating aggregation)
│   │   ├── middleware/    auth/RBAC, validation, rate limits, error handling
│   │   ├── validators/    Zod schemas for every endpoint
│   │   └── utils/         AppError, JWT/cookie helpers, request status state machine
│   ├── scripts/seed.js    creates the admin account and default categories
│   └── tests/             automated tests (node:test)
├── frontend/
│   ├── app/               pages (public, customer/, provider/, admin/, requests/, profile/, status/)
│   ├── components/        UI primitives, Navbar, AuthProvider, forms, lists
│   └── lib/               api client, formatting helpers, useFetch hook
└── docs/                  ARCHITECTURE, API, DEPLOYMENT, TESTING, AI_ACTIVITY_LOG
```

## Run locally (Windows PowerShell)
Requirements: Node.js 20 or newer, and a MongoDB database (a free MongoDB Atlas cluster is easiest; see
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) step 1).

**1. Backend**
```powershell
cd backend
npm install
copy .env.example .env
# Edit .env: set MONGODB_URI, JWT_SECRET (long random string), and the ADMIN_* values
npm run seed        # creates the admin account + 7 default categories (safe to re-run)
npm run seed:demo   # optional: demo providers, customers, services, requests and reviews (see below)
npm run dev         # API on http://localhost:5000
```
**2. Frontend** (second terminal)
```powershell
cd frontend
npm install
copy .env.example .env.local
npm run dev         # http://localhost:3000
```
Open http://localhost:3000, then http://localhost:3000/status to confirm the API and database are connected.

### Demo data (optional)
`npm run seed:demo` (after `npm run seed`) adds 3 providers, 2 customers, 10 services across the default categories,
8 requests in different statuses and 2 reviews, so the app looks populated for screenshots and demos. Set
`DEMO_PASSWORD` in `backend/.env` first; every demo account uses that password. It is safe to re-run (nothing is
duplicated) and it refuses to run when `NODE_ENV=production`. Demo logins: `priya.sharma@skillbridge-demo.example`,
`rahul.verma@...`, `ananya.rao@...` (providers) and `karan.mehta@...`, `sneha.iyer@...` (customers).

## Scripts
| Where | Command | Purpose |
|---|---|---|
| backend | `npm run dev` | API with auto-reload |
| backend | `npm start` | API (production) |
| backend | `npm test` | automated tests (no database needed) |
| backend | `npm run seed` | admin account + default categories |
| backend | `npm run seed:demo` | optional demo data for screenshots (never in production) |
| frontend | `npm run dev` / `npm run build` / `npm start` | develop / build / serve |

## Environment variables
| File | Variable | Purpose |
|---|---|---|
| backend/.env | `PORT`, `NODE_ENV` | Server port / mode |
| backend/.env | `MONGODB_URI` | MongoDB connection string (required) |
| backend/.env | `JWT_SECRET`, `JWT_EXPIRES_IN` | Session token signing (secret required) |
| backend/.env | `CLIENT_ORIGIN` | Comma-separated allowed browser origins (CORS). Must include your frontend URL. |
| backend/.env | `DEMO_PASSWORD` | Password for all demo accounts created by `npm run seed:demo` |
| backend/.env | `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used only by `npm run seed` |
| frontend/.env.local | `API_PROXY_TARGET` | Backend URL the frontend proxies `/api/*` to |

## Architecture
```
Browser ──► Next.js / React (Vercel) ──/api/* proxy──► Express REST API (Render) ──► MongoDB Atlas
```
- The browser only talks to the frontend origin; Next.js forwards `/api/*` to Express, so the httpOnly login cookie stays first-party.
- Express layers: routes (guards) -> controllers -> services -> Mongoose models, with Zod validation and one central error handler.
- Request lifecycle: `pending -> accepted | rejected`, `accepted -> in_progress -> completed`, `pending | accepted -> cancelled`.
  Rules live in `backend/src/utils/requestStatus.js`. Details and design decisions: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

The frontend is React (Next.js App Router, JavaScript); all UI is built from React components and hooks.

## Screenshots
Captured from the deployed app. Demo data comes from `npm run seed:demo`.

### Home
![Home](docs/screenshots/home.png)

Landing page with a search box, category cards (loaded from the API) and the latest services. Loading shows skeleton
cards; if the API fails, an error with a retry button is shown instead.

### Browse and filter services
![Browse services](docs/screenshots/browse.png)

Public search by keyword, category, location and price range, with sorting and pagination. The filters live in the URL,
so a filtered view can be shared or reloaded.

### Service detail
![Service detail](docs/screenshots/service-detail.png)

Price, provider profile and reviews. A logged-in customer can send a request from here; guests are asked to log in, and
providers and admins see that only customers can request.

### Mobile
![Mobile view](docs/screenshots/mobile.png)

The layout is responsive: the navigation collapses into a menu and cards stack into a single column.

## Testing
- `cd backend && npm test` - 96 automated tests (routes, validation, auth, RBAC, state machine, reviews, admin, CORS).
  They run without a database by stubbing the Mongoose models.
- Test files: `admin.routes.test.js`, `auth.routes.test.js`, `auth.validators.test.js`, `cors.test.js`, `health.test.js`,
  `request.routes.test.js`, `requestStatus.test.js`, `review.test.js`, `seedDemo.test.js`, `service.routes.test.js`,
  `service.validators.test.js`, `user.model.test.js`, `utils.test.js`, plus `integration.flow.test.js` (skipped unless
  `TEST_MONGODB_URI` is set).
- `TEST_MONGODB_URI` enables an end-to-end test against a real MongoDB (see [docs/TESTING.md](docs/TESTING.md)).
- Manual checklist: [docs/TESTING.md](docs/TESTING.md).

| Check | Result |
|---|---|
| `npm test` (backend, Windows) | 96 tests: 96 pass, 0 fail; the integration test file is skipped without `TEST_MONGODB_URI` |
| Integration test with MongoDB | Not run (the app itself was exercised end to end against MongoDB Atlas) |
| `npm run build` (frontend) | Succeeds; the same build runs on Vercel for every deploy |
| Manual workflow checklist | Run locally against Atlas and again on the deployed site: register/login, request, accept, in progress, complete, review, admin |

## Known limitations
No email verification or password reset, payments, chat, notifications or image uploads (image URL only). Free-tier
Render instances sleep when idle (first request is slow). Full list: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## AI-Assisted Development Experience
**Claude Cowork** was used for planning and for generating the initial implementation module by module (architecture,
backend, frontend, tests, documentation). Every module was run against automated tests before moving on; the
development log is in [docs/AI_ACTIVITY_LOG.md](docs/AI_ACTIVITY_LOG.md). I reviewed the code and can explain it.

**Code0 (VS Code extension)** was used for five documented activities. I reviewed each `git diff` and re-ran
`npm test` myself before committing.

### Activity 1 - Remove a test deprecation warning
- **Task given to Code0:** find why the test run printed a Mongoose warning and fix it without changing behaviour.
- **How it helped:** it found that three test files used `validateSync()` and rewrote them to `await validate()` with
  try/catch for the expected-error cases.
- **What I independently verified:** `npm test` before and after; the warning is gone and the suite still passes.
- **Outcome:** `user.model.test.js`, `review.test.js`, `seedDemo.test.js` (included in the first push).

### Activity 2 - Enforce one open request per service and customer at the database level
- **Task given to Code0:** the duplicate-request check was a read followed by a write, so two simultaneous requests
  could both pass. Add a partial unique index and map the duplicate-key error to the existing 409 response.
- **How it helped:** it added the index on `{ service, customer }` for open statuses, wrapped `Request.create` to
  turn error code 11000 into the same 409, and added a test for that race.
- **What I independently verified:** `npm test` (96/96); `git diff` read line by line. My first single large prompt
  looped for almost five minutes without editing anything and described code that does not exist, so I split the work
  into three small prompts (model, controller, test), which worked.
- **Outcome:** commit `94bd22e`.

### Activity 3 - GitHub Actions CI
- **Task given to Code0:** add a CI workflow that runs the backend tests and the frontend build.
- **How it helped:** it created `.github/workflows/ci.yml` with a backend job (Node 22, `npm ci`, `npm test`) and a
  frontend job (`npm ci`, `npm run build`), with npm caching and no secrets.
- **What I independently verified:** I read the workflow and confirmed it needs no secrets. I could not lint the YAML
  locally, so the Actions tab is the real check.
- **Outcome:** commit `6f471de`.

### Activity 4 - Read-only security review
- **Task given to Code0:** review the backend for security problems without changing files.
- **How it helped:** it reported two findings.
- **What I independently verified:** one finding was a false positive (it claimed no password strength check, but the
  Zod validator enforces it at the route). The other was valid but low risk (`trust proxy` is hardcoded to 1, which
  matches a single reverse proxy such as Render). I changed nothing.
- **Outcome:** no code change; the false positive is a reminder to verify AI claims against the code.

### Activity 5 - Align documentation with reality
- **Task given to Code0:** make the README and testing guide match the real test count, test files and env variables.
- **How it helped:** it updated counts, listed the test files and added the `DEMO_PASSWORD` variable.
- **What I independently verified:** compared every number against `npm test` output.
- **Outcome:** commit `ad23807`.

**Problems along the way:** Code0 first failed with `API Error: Connection refused` on the Claude provider even though
my network and DNS were fine; switching its AI provider to OpenRouter fixed it. It also needs an approved plan before
"coffee mode" starts, which I had misread as a toggle.

## Documentation
- [Architecture and design decisions](docs/ARCHITECTURE.md)
- [API reference](docs/API.md)
- [Deployment guide (Atlas + Render + Vercel)](docs/DEPLOYMENT.md)
- [Testing guide and manual checklist](docs/TESTING.md)
- [AI-assisted development log](docs/AI_ACTIVITY_LOG.md)
