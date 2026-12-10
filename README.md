# SkillBridge - Skill & Service Marketplace

SkillBridge connects **customers** who need a service with **providers** who offer it (web development, graphic
design, video editing, photography, digital marketing, content writing, UI/UX design). Customers browse and search
listings, send requests, track them through a defined lifecycle and review completed work. Providers manage their
listings and respond to requests. Administrators moderate users, services, categories and reviews.

Deliberately simple and rules-based: no AI/ML, no payments, no real-time chat, no file uploads.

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
_To be added before submission: capture real screenshots from the running app and save them in `docs/screenshots/`._

<!-- Uncomment once the files exist:
![Home](docs/screenshots/home.png)
![Browse services](docs/screenshots/browse.png)
![Service detail](docs/screenshots/service-detail.png)
![Request timeline](docs/screenshots/request-timeline.png)
![Provider requests](docs/screenshots/provider-requests.png)
![Admin dashboard](docs/screenshots/admin-dashboard.png)
![Mobile view](docs/screenshots/mobile.png)
-->

## Testing
- `cd backend && npm test` - 95 automated tests (routes, validation, auth, RBAC, state machine, reviews, admin, CORS).
  They run without a database by stubbing the Mongoose models.
- Test files: `admin.routes.test.js`, `auth.routes.test.js`, `auth.validators.test.js`, `cors.test.js`, `health.test.js`,
  `request.routes.test.js`, `requestStatus.test.js`, `review.test.js`, `seedDemo.test.js`, `service.routes.test.js`,
  `service.validators.test.js`, `user.model.test.js`, `utils.test.js`, plus `integration.flow.test.js` (skipped unless
  `TEST_MONGODB_URI` is set).
- `TEST_MONGODB_URI` enables an end-to-end test against a real MongoDB (see [docs/TESTING.md](docs/TESTING.md)).
- Manual checklist: [docs/TESTING.md](docs/TESTING.md).

| Check | Result on developer machine |
|---|---|
| `npm test` (backend) | _record your actual result_ |
| Integration test with MongoDB | _record your actual result_ |
| `npm run build` (frontend) | _record your actual result_ |
| Manual workflow checklist | _record your actual result_ |

## Known limitations
No email verification or password reset, payments, chat, notifications or image uploads (image URL only). Free-tier
Render instances sleep when idle (first request is slow). Full list: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## AI-Assisted Development Experience
**Claude Cowork** was used for planning and for generating the initial implementation module by module (architecture,
backend, frontend, tests, documentation). Every module was run against automated tests before moving on; the
development log is in [docs/AI_ACTIVITY_LOG.md](docs/AI_ACTIVITY_LOG.md). I reviewed the code and can explain it.

**Code0 (VS Code extension)** was used for the documented activities below.

> _Fill in each activity only after you have really done it with Code0. Delete this note and any unused activity._

### Activity 1 - _title_
- **Task given to Code0:** _the prompt you used_
- **How it helped:** _what Code0 produced or explained_
- **What I independently verified:** _commands run, results, manual checks_
- **Outcome:** _what changed in the project (files / commit)_

### Activity 2 - _title_
- **Task given to Code0:**
- **How it helped:**
- **What I independently verified:**
- **Outcome:**

### Activity 3 - _title_
- **Task given to Code0:**
- **How it helped:**
- **What I independently verified:**
- **Outcome:**

## Documentation
- [Architecture and design decisions](docs/ARCHITECTURE.md)
- [API reference](docs/API.md)
- [Deployment guide (Atlas + Render + Vercel)](docs/DEPLOYMENT.md)
- [Testing guide and manual checklist](docs/TESTING.md)
- [AI-assisted development log](docs/AI_ACTIVITY_LOG.md)
