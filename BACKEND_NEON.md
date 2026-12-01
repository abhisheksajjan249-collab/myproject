# Neon (Postgres) backend — setup

The code for a Neon backend is already wired for this app's architecture
(Vite SPA + Vercel serverless functions). Run the steps below **on your own
machine / Vercel** — they need internet, which the build sandbox does not have.

## What's included
- Driver: **`@neondatabase/serverless`** (added to `package.json`) — the correct
  driver for serverless/edge functions.
- `db/schema.sql` — tables for `people`, `leaves`, `announcements`.
- `api/_db.js` — shared Neon client; reads `DATABASE_URL` (or `POSTGRES_URL`).
- `api/health-db.js` — `GET /api/health-db` connectivity proof.
- `api/people.js` — first wired service (`GET` list, `POST` create).

## 1. Install the Neon CLI
```bash
npm i -g neon@latest      # if this fails, prefix commands with: npx neon@latest
```
If a browser sign-in opens, complete it there. If it times out, run `neon login`
and retry.

## 2. Init + deploy (in the project root)
```bash
neon init -y --org-id org-lucky-heart-29927014 \
  --project-id purple-wildflower-50746365 \
  --branch production --services postgres

neon deploy
```
`neon deploy` provisions Postgres and writes the connection string into
`.env.local` (or `.env`). Make sure the variable is named `DATABASE_URL`
(the code also accepts `POSTGRES_URL`).

## 3. Install deps + create the tables
```bash
npm install
neon sql -f db/schema.sql     # or paste db/schema.sql into the Neon SQL editor
```

## 4. Build (proves it compiles)
```bash
npm run build
```

## 5. Prove the services work end to end
```bash
# locally with the Vercel dev runtime (serves /api functions):
npx vercel dev
# then, in another terminal:
curl http://localhost:3000/api/health-db      # -> {"ok":true,"now":...,"tables":[...]}
curl http://localhost:3000/api/people         # -> []  (empty until you add people)
curl -X POST http://localhost:3000/api/people \
  -H 'content-type: application/json' \
  -d '{"role":"employee","firstName":"Test","lastName":"User","email":"test@codeorigin.ai"}'
curl http://localhost:3000/api/people         # -> [ the created person ]
```
> Plain `npm run dev` (Vite) does NOT run `/api/*.js` functions — use
> `vercel dev` (or deploy to Vercel) to exercise the database routes.

## 6. Deploy to Vercel
- Import the repo on vercel.com.
- Add the env var from `neon deploy` (`DATABASE_URL`) in
  Project → Settings → Environment Variables (and `OPENROUTER_API_KEY` for AI).
- Redeploy, then open `https://<your-app>/api/health-db` to confirm `ok:true`.

## Next: move the UI off localStorage
`src/context/HRContext.tsx` currently persists to `localStorage`. To use the DB,
replace its load/save with `fetch('/api/people')` etc. (routes for `leaves` and
`announcements` follow the same pattern as `api/people.js`). Tell me once the DB
is provisioned and I'll wire the context + remaining routes.

## Security note
`db/schema.sql` stores `password` in plain text to match the current demo. Before
production, hash passwords (e.g. bcrypt in an `/api/auth` route) and stop sending
them to the client.
