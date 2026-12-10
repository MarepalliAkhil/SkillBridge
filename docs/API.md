# SkillBridge API Reference

Base path: `/api/v1`. All responses are JSON: `{ success: true, data?, message? }` or
`{ success: false, message, details? }`. Authentication is an httpOnly cookie named `token` set by login/register.

CORS: browser origins must be listed in `CLIENT_ORIGIN`, otherwise the API answers 403.

Roles: `customer`, `provider`, `admin`. Status codes: 400 validation, 401 not logged in, 403 wrong role, 404 not found,
409 conflict (duplicate/invalid state).

## Health
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/health` | public | API and database status (`ok` / `degraded`). Alias also at `/health` (no prefix). |

## Auth
| Method | Path | Access | Body / notes |
|---|---|---|---|
| POST | `/auth/register` | public | `{ name, email, password, role: "customer"\|"provider" }`. Password 8-72 chars, letter + number. Admins cannot self-register. Sets cookie. |
| POST | `/auth/login` | public | `{ email, password }`. Same 401 message for wrong email/password. Deactivated users get 403. |
| POST | `/auth/logout` | public | Clears the cookie. |
| GET | `/auth/me` | logged in | Current user. |
| PATCH | `/auth/me` | logged in | `{ name?, providerProfile?: { bio, location, phone } }` (profile applies to providers only). |

Register and login are rate limited (20 attempts / 15 min / IP).

## Categories
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/categories` | public | Active categories. Admins may add `?includeInactive=true`. |
| POST | `/categories` | admin | `{ name, description? }`. Slug is generated. Duplicate name -> 409. |
| PATCH | `/categories/:id` | admin | `{ name?, description?, isActive? }` |
| DELETE | `/categories/:id` | admin | 409 if any service uses it (deactivate instead). |

Default categories are created by `npm run seed`.

## Services
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/services` | public | Active services only. Query: `q` (title/description), `category` (id), `location`, `minPrice`, `maxPrice`, `sort` (`newest`\|`price_asc`\|`price_desc`\|`rating`), `page`, `limit` (max 50). Returns `data.services` + `pagination`. |
| GET | `/services/mine` | provider | Own services, including deactivated. |
| GET | `/services/:id` | public | Deactivated services are only visible to the owner/admin (404 otherwise). |
| POST | `/services` | provider | `{ category, title, description, price, priceUnit?: fixed\|hour\|project, location, imageUrl? }`. Provider is taken from the session. |
| PATCH | `/services/:id` | provider (owner) | Any of the create fields plus `isActive`. Deactivating = removing from the marketplace. |

## Requests (service requests)
Lifecycle: `pending -> accepted | rejected` (provider), `accepted -> in_progress -> completed` (provider),
`pending | accepted -> cancelled` (customer). Anything else returns 409. Every change is appended to `statusHistory`.

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/requests` | customer | `{ service, message (10-1000), preferredDate? (YYYY-MM-DD, not in the past) }`. 404 if the service is inactive; 409 if the customer already has an open request for it. |
| GET | `/requests/mine` | customer | Query: `status`, `page`, `limit`. |
| GET | `/requests/incoming` | provider | Same query. Includes the customer's name and email. |
| GET | `/requests/:id` | participant or admin | Returns `request` and `allowedActions` (the statuses the caller may move it to). Non-participants get 404. |
| PATCH | `/requests/:id/status` | customer / provider (participant) | `{ status, note? }`. Admins get 403. Uses an atomic compare-and-set, so concurrent updates return 409 instead of corrupting history. |

## Reviews
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/requests/:id/review` | customer of the request | `{ rating: 1-5 integer, comment? }`. Only for `completed` requests, once per request (409 otherwise). Updates the service's `avgRating` / `reviewCount`. |
| GET | `/services/:id/reviews` | public | Paginated, newest first. |

## Admin (all routes require role `admin`)
| Method | Path | Notes |
|---|---|---|
| GET | `/admin/stats` | Counts of users by role, services (total/active), requests by status, reviews, categories. |
| GET | `/admin/users` | Query: `q` (name/email), `role`, `isActive`, `page`, `limit`. |
| PATCH | `/admin/users/:id/status` | `{ isActive }`. Admin accounts cannot be deactivated. Deactivating a provider also deactivates their services. |
| GET | `/admin/services` | Query: `q`, `isActive`, `page`, `limit` (includes inactive). |
| PATCH | `/admin/services/:id/status` | `{ isActive }` moderation switch. |
| GET | `/admin/reviews` | Paginated. |
| DELETE | `/admin/reviews/:id` | Deletes the review and recalculates the service rating. |
