# AI-Assisted Development Log

Record of AI-assisted work (Claude Cowork for planning/development; Code0 extension activity can be added here).

## Module 1 - Foundation
- Reviewed the empty project directory; agreed architecture and stack with the developer.
- Generated backend scaffold: config (env, db), AppError, notFound + central errorHandler, health route/controller,
  app/server split, security middleware (helmet, CORS allowlist, rate limit, body limit).
- Generated frontend scaffold: Next.js + Tailwind, `/api` rewrite proxy, API helper, ApiStatus component.
- Verified: 4 backend tests pass; frontend production build succeeds; health endpoint reachable directly and through
  the Next.js proxy; server fails fast on missing/unreachable MongoDB.
- Not yet verified: connection to a real MongoDB/Atlas instance; browser rendering of the status component.

## Module 2 - Auth + RBAC
- Added User model, bcrypt hashing, JWT in httpOnly cookie, `protect` / `optionalAuth` / `restrictTo` middleware,
  Zod validation middleware, auth rate limiter, admin seed script (`npm run seed`).
- Verified: 24 automated tests pass (models stubbed; no database). Real-database behaviour NOT verified in the sandbox.

## Module 3 - Categories + services + search
- Added Category and Service models, Zod validators, controllers and routes; public search/filter/sort/pagination
  (regex search with escaped input); provider create/update with ownership checks; seed of 7 default categories.
- Verified: 48 automated tests pass (stubbed models; the exact MongoDB filter object is asserted). Real MongoDB queries NOT verified in the sandbox.

## Modules 4-6 - Requests, Reviews, Admin
- Request lifecycle implemented as a data-driven state machine (`utils/requestStatus.js`) with an atomic
  compare-and-set status update; reviews with a unique-per-request index and rating aggregation; admin API.
- Verified: 78 automated tests pass in total (stubbed models). Real MongoDB behaviour (indexes, aggregation,
  atomic update) NOT verified in the sandbox; covered by the gated integration test added in module 8.

## Modules 7-8 - Frontend, tests, deployment docs
- Frontend: AuthProvider/RequireRole guards, Navbar, UI primitives (loading/empty/error states), public browse and
  detail pages, customer/provider request workflow, provider service management, profile, admin area (stats, users,
  categories, services, reviews), `/status` page for deployment checks.
- Fixes found during development: backend dependencies were missing from the project `package.json` (verified fixed with
  a clean `npm ci`); public service endpoints leaked the provider phone number (fixed + regression test); CORS rejection
  returned 500 instead of 403 (fixed + tests).
- Added a database integration test gated behind `TEST_MONGODB_URI`, plus DEPLOYMENT.md and TESTING.md.
- Verified in the sandbox: 82 automated backend tests pass; frontend production build succeeds (20 routes); all routes
  respond over `next start`; API proxy works. NOT verified: real MongoDB behaviour, browser interaction with the UI, Windows install.

## Code0 activities (VS Code extension)
Five activities are described in the README under "AI-Assisted Development Experience": test warning cleanup,
database-level duplicate-request guard, CI workflow, read-only security review, documentation alignment. Every change
was reviewed with `git diff` and verified with `npm test` (now 96 tests) before it was committed.

## Deployment
- Backend on Render (root directory `backend`), frontend on Vercel (root directory `frontend`, `API_PROXY_TARGET` set
  to the Render URL), database on MongoDB Atlas M0. `CLIENT_ORIGIN` on Render must equal the Vercel URL exactly.
- First Render deploy failed with `querySrv EBADNAME _mongodb._tcp.<cluster>` because `MONGODB_URI` still held the
  placeholder text; fixed by setting the real connection string. Login then failed with a CORS error until
  `CLIENT_ORIGIN` was set to the Vercel URL.

## UI redesign (after deployment)
Show/hide password field, skeleton loading states, new bridge-arch logo and favicon, original SVG background,
glassmorphism surfaces, neutral black palette with light-black hover states. Checked with a clean frontend build.
