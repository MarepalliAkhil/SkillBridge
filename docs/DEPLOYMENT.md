# Deployment Guide (free tier)

Order matters: database -> backend -> frontend -> connect them.

## 1. MongoDB Atlas (database)
1. Create a free account at mongodb.com/atlas and a free **M0** cluster.
2. **Database Access** -> add a database user (username + password). Avoid special characters in the password, or URL-encode them.
3. **Network Access** -> add IP `0.0.0.0/0` (allow from anywhere). Render's free tier has no fixed IP.
4. **Connect** -> Drivers -> copy the connection string and put the database name before the `?`:
   `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/skillbridge?retryWrites=true&w=majority`
5. Seed the data from your own machine (uses your local `backend/.env`):
   `cd backend && npm run seed`

## 2. Render (backend)
1. New -> **Web Service** -> connect the GitHub repo. **Root Directory:** `backend`.
2. Runtime Node, Build Command `npm install`, Start Command `npm start`, instance type Free.
3. Environment variables:
   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGODB_URI` | the Atlas string from step 1 |
   | `JWT_SECRET` | a long random string (e.g. 48+ random characters) |
   | `CLIENT_ORIGIN` | your Vercel URL, e.g. `https://skillbridge.vercel.app` (add `,http://localhost:3000` if you also test locally) |
4. Health Check Path: `/health`.
5. After deploy, open `https://<your-service>.onrender.com/api/v1/health` - expect `"status":"ok","database":"connected"`.

> **Cold starts:** free Render services sleep after ~15 minutes idle; the first request can take 30-60 seconds.
> Open the site once before a demo. An external uptime monitor pinging `/health` every 10 minutes also keeps it warm.

## 3. Vercel (frontend)
1. Import the same repo. **Root Directory:** `frontend`. Framework preset: Next.js.
2. Environment variable: `API_PROXY_TARGET` = your Render URL (no trailing slash), e.g. `https://skillbridge-api.onrender.com`.
3. Deploy. Then update `CLIENT_ORIGIN` on Render to the final Vercel URL and redeploy/restart the backend.

## 4. Verify
- `https://<vercel-url>/status` shows API `ok` and Database `connected`.
- Register a customer and a provider, create a service, send a request, accept and complete it, leave a review.
- Log in with the seeded admin and open the admin dashboard.

## Why CLIENT_ORIGIN matters
The browser talks only to Vercel (`/api/...`). Vercel forwards those calls to Render, and the browser's `Origin`
header (your Vercel URL) is forwarded too. The API rejects origins that are not in `CLIENT_ORIGIN` with a 403
("Origin not allowed by CORS policy"). Vercel *preview* URLs differ from the production URL, so add them if you use them.

## Troubleshooting
| Symptom | Likely cause |
|---|---|
| Backend exits with "Missing required environment variable(s)" | `MONGODB_URI` or `JWT_SECRET` not set on Render |
| "connect ECONNREFUSED" / "Server selection timed out" | Atlas network access not open, wrong password, or wrong URI |
| 403 "Origin not allowed by CORS policy" | `CLIENT_ORIGIN` does not match the frontend URL exactly (scheme, no trailing slash) |
| Login works but you are logged out on refresh | Cookie not being stored: confirm the site is served over https and `API_PROXY_TARGET` is correct |
| First request very slow | Render free instance waking up |
