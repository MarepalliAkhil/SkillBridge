# SkillBridge Architecture (approved)

```
Browser -> Next.js (Vercel) --/api/* rewrite--> Express API (Render) --> MongoDB Atlas
```

## Decisions
- JavaScript throughout (no TypeScript); Next.js App Router + Tailwind CSS; Express 5; Mongoose.
- Single provider per service. No payments, chat, or AI/ML. No file uploads (image URLs only).
- Roles: `customer`, `provider`, `admin`. JWT in an httpOnly cookie, bcrypt password hashing, RBAC middleware.
- The frontend proxies `/api/*` to the backend, keeping cookies same-origin and avoiding CORS issues.

## Data model
`users`, `categories`, `services`, `requests`, `reviews` (fields and indexes as agreed in the architecture review).

## Request lifecycle
`pending -> accepted | rejected -> in_progress -> completed`; a customer may cancel while `pending` or `accepted`.
Every transition is validated server-side by role and recorded in `statusHistory`.
Reviews: only the customer of a `completed` request, once per request.

## API base path
`/api/v1` (health: `GET /api/v1/health`, alias `GET /health`).

## Design decisions (useful to explain)
- **httpOnly JWT cookie + same-origin proxy:** the token is unreadable by page scripts (XSS) and `SameSite=Lax`
  limits CSRF; proxying `/api` through Next.js keeps the cookie first-party on Vercel/Render.
- **Layering:** routes (wiring + guards) -> controllers (HTTP) -> services (shared logic) -> models. Validation is a
  separate Zod layer that also strips unknown fields, which prevents mass-assignment (e.g. sending `role: "admin"`).
- **Request lifecycle as data:** `utils/requestStatus.js` holds the allowed transitions per role; the controller just
  asks `canTransition(role, from, to)`. Updates use an atomic `findOneAndUpdate({ status: current })` so concurrent
  changes cannot both succeed. Every change is appended to `statusHistory`.
- **Service snapshot on requests:** title/price are copied into the request so history stays correct if the listing changes.
- **Reviews:** unique index on `request` guarantees one review per request; `avgRating`/`reviewCount` are stored on
  the service and recomputed on create/delete so listings never aggregate on read.
- **Soft deactivation:** services/users are deactivated, not deleted, so requests and reviews keep their references.
- **Search:** case-insensitive regex on title/description with user input escaped. Simple and supports partial words;
  at larger scale a MongoDB text/Atlas Search index would replace it.
- **Privacy:** passwordHash is `select:false`; provider phone is only returned on request detail (participants), never on public service endpoints.
- **Error handling:** one `errorHandler` maps validation, cast, duplicate-key and operational errors to a consistent JSON shape; stack traces only outside production.

## Known limitations (by design for the 72-hour scope)
- No email verification or password reset; no payments, chat, notifications or image uploads (image URL only).
- Reactivating a provider does not automatically re-list their services.
- An admin-deleted review cannot be re-submitted for that request.
- Client-side route guards are UX only; the API is the source of truth for authorisation.
- Free-tier hosting: Render cold starts; Mongoose queries fail after ~10s if the database is unreachable.

## Module plan (all implemented)
1. Foundation 2. Auth + RBAC 3. Categories + services + search 4. Requests lifecycle 5. Reviews 6. Admin
7. Frontend 8. Tests, deployment, documentation
