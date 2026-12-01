# Live backend (Neon Postgres) — setup & how it works

The app is now **fully backend-driven**. There is no dummy/seed data — every
record (users, people, leaves, announcements) lives in Postgres and is created
through the app. Auth is server-side with hashed passwords and signed tokens.

## Roles & flow
1. **Super Admin** — hidden login at **`/admin`**. Created automatically from
   `SUPERADMIN_USERNAME` / `SUPERADMIN_PASSWORD` on first login.
   Defaults: username `codeorigin@1234raghuaadvik`, password `raghuaadvik`.
   → Super Admin creates **HR** accounts (username + password).
2. **HR** — signs in at `/login`, manages employees/interns, leaves,
   announcements. HR creates each **employee** with a username + password.
3. **Employee** — signs in at `/login` with the credentials HR gave them; sees
   their own home, profile and time-off.

## API routes (serverless, under /api)
- `POST /api/auth/login`, `GET /api/auth/me`
- `GET/POST/DELETE /api/admin/hr`  (super admin only)
- `GET/POST/PATCH/DELETE /api/people`
- `GET/POST/PATCH/DELETE /api/leaves`
- `GET/POST/DELETE /api/announcements`
- `GET /api/health-db`  (connection check)
Driver: **`@neondatabase/serverless`**. Tables auto-create on first request.

## Setup (on a machine with internet)
1. Put real values in `.env` (see `.env.example`). **Replace
   `YOUR_NEW_PASSWORD`** in `DATABASE_URL` with the real Neon password.
2. Provision / pull env (optional if you already have DATABASE_URL):
   ```bash
   npm i -g neon@latest
   neon init -y --org-id org-lucky-heart-29927014 \
     --project-id purple-wildflower-50746365 --branch production --services postgres
   neon deploy
   ```
3. Install + build:
   ```bash
   npm install
   npm run build        # must pass
   ```
4. Run with the API working locally (the Vite dev server now also serves /api):
   ```bash
   npm run dev          # http://localhost:5174  (and your LAN IP for mobile)
   ```

## Prove it works (end to end)
```bash
# 1) DB connects:
curl http://localhost:5174/api/health-db
#    -> {"ok":true,"now":"...","tables":["announcements","leaves","people","users"]}

# 2) Super admin login (also seeds the super admin on first call):
curl -X POST http://localhost:5174/api/auth/login \
  -H 'content-type: application/json' \
  -d '{"username":"codeorigin@1234raghuaadvik","password":"raghuaadvik"}'
#    -> {"token":"...","user":{"role":"super_admin",...}}
```
Then in the browser:
- Open **`/admin`** → log in as super admin → **create an HR** account.
- Open **`/login`** → sign in as that HR → **register an employee** (set their
  username + password).
- Open **`/login`** in another browser/phone → sign in as that employee → you
  see your Home/Profile. All of it is saved in Neon.

## Deploy to Vercel
- Import the repo. Add env vars in Settings → Environment Variables:
  `DATABASE_URL`, `SUPERADMIN_USERNAME`, `SUPERADMIN_PASSWORD`,
  `OPENROUTER_API_KEY` (and optionally `AUTH_SECRET`).
- Redeploy. Verify `https://<app>/api/health-db` → `ok:true`.

## Security notes
- Passwords are hashed with scrypt; the API never returns them.
- Set a strong `AUTH_SECRET` in production.
- Rotate the OpenRouter key (it was shared) and set a spend limit.
