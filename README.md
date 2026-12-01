# CodeOrigin.AI — HR Console
# CodeOrigin.AI — HR Console

An HR registration & tracking application for **CodeOrigin.AI**. HR signs in and
registers, searches, filters and tracks **employees** and **interns**, with a live
dashboard of headcount, departments and workforce status.

## ▶ Fastest way to see it: `standalone.html` (no install)

Open **`standalone.html`** directly in any modern browser — just double-click the
file, or host it anywhere static. It's a single, self-contained build (React +
Tailwind loaded from a CDN) with the **full app and the 2026 dark/glass design**:
**role-based login (HR admin + employee)** with HR-managed credentials, dashboard,
employees, interns, departments, register forms, 3D-tilt cards and local
persistence. No `npm install`, no dev server, no tooling required.
Demo logins — HR: `hr@codeorigin.ai` / `admin123`, employee:
`aarav.sharma@codeorigin.ai` / `welcome123`.

> Needs an internet connection the first time so the browser can fetch React and
> Tailwind from the CDN. Everything else (your data) lives in the browser.

The Vite project below is the production-grade version of the same app for when
you add a real backend.

This is the **frontend layer**. Data persists in the browser (localStorage) with
seeded sample records, so the whole app is fully interactive before any backend
exists. The data access is isolated in one place (`src/context/HRContext.tsx`) so
it can be swapped for a real API later without touching the UI.

## Tech stack

- **React 18 + TypeScript** + **Vite**
- **Tailwind CSS** for styling
- **Framer Motion** for animations (page transitions, staggered reveals, animated
  counters, hover/press micro-interactions)
- **React Router** for navigation
- **lucide-react** icons

## Getting started

Requires Node.js 18+ and a network connection for the first install.

```bash
npm install
npm run dev      # start the dev server (Vite prints the local URL)
```

Other scripts:

```bash
npm run build      # type-check + production build into dist/
npm run preview    # preview the production build
npm run typecheck  # TypeScript project build / type check
```

### Demo login

The login screen is prefilled with demo credentials:

- Email: `hr@codeorigin.ai`
- Password: `demo1234`

(Auth is mocked on the client for now.)

## Project structure

```
src/
  main.tsx              App bootstrap (Router + HRProvider)
  App.tsx               Routes + auth guard
  index.css             Tailwind layers + component classes
  types/                Shared domain types (Person, Role, Status, …)
  data/mockData.ts      Seed records + departments + avatar palette
  context/HRContext.tsx Single source of truth (people, auth, CRUD, persistence)
  lib/format.ts         Formatting helpers (dates, INR, tenure, status meta)
  components/           Reusable UI (Sidebar, Topbar, Modal, PersonForm, cards…)
  pages/                Login, Dashboard, Employees, Interns, Departments,
                        PersonDetail, Settings
```

## Brand & platforms

- The logo is an **original inline SVG recreation** of the CodeOrigin.AI mark
  (amber angular "C" + dark circuit "C"), in `src/components/Logo.tsx`
  (`<Logo />` / `<BrandMark />`). It scales crisply at any size and flips its
  dark tone to white on dark surfaces.
- The whole UI is themed to the logo palette: **orange → amber** gradients with a
  dark **ink** base; interns use a complementary sky tone so they read distinctly.
- **Responsive** from mobile to desktop. It's also an installable **PWA**
  (`site.webmanifest`, maskable icon, Apple touch icon, `theme-color`,
  `apple-mobile-web-app` meta and iOS safe-area insets), so it can be added to the
  home screen and run full-screen on **iOS and Android** as well as desktop/laptop.

## Screens

- **Login** — branded split-screen with animated gradient backdrop.
- **Dashboard** — animated stat counters, headcount-by-department bars,
  workforce-status breakdown, recent registrations.
- **Employees / Interns** — searchable, filterable card grid with a validated
  "Register" modal (role-specific fields: manager/CTC vs mentor/stipend/university).
- **Person detail** — full profile, inline status switching, remove with confirm.
- **Departments** — per-team headcount cards.
- **Settings** — account info and reset-to-sample-data.

## Wiring a backend later

All reads and writes go through `useHR()` in `src/context/HRContext.tsx`
(`people`, `addPerson`, `updatePerson`, `removePerson`, `login`, `logout`).
Replace the localStorage implementation there with API calls and the UI keeps
working unchanged.

## Roles & login

Two sign-in modes, chosen with the tabs on the login screen:

- **HR / Admin** — full control: dashboard, all employees & interns, register
  people, edit status, remove, and manage each person's login credentials.
  Demo account: `hr@codeorigin.ai` / `admin123`.
- **Employee** — signs in with the username + password HR created for them and
  sees only their own profile (read-only). Demo account:
  `aarav.sharma@codeorigin.ai` / `welcome123`.

When HR registers a person, HR sets a username and a temporary password (there's
a one-click generator). HR can reset these any time from the person's profile
under **Login access**.

> Security note: this frontend stores credentials in `localStorage` in plain
> text for the demo. A real backend must hash passwords and issue tokens — the
> auth logic is isolated in `src/context/HRContext.tsx` for exactly that swap.

## Leave & time off

- **HR → Leaves**: mark approved leave for anyone (type, date range, reason),
  see **who's on leave today**, and **approve/reject** employee requests.
- **Employee → Time off**: see **who's out of office today** across the org,
  review their own leave history, and **request leave** (goes to HR as pending).
- The **dashboard** shows an **On leave today** stat. Leave data persists in the
  browser alongside people, and the seed includes someone out today so the views
  are never empty.

## Notifications & AI assistant

- The **bell** in the top bar now opens a dropdown of role-aware alerts: HR sees
  pending leave requests, who's out today and recent joiners; employees see the
  status of their requests and who's out. An unread badge clears when opened.
- **Ask AI** opens an assistant powered by **OpenRouter**. HR gets a copilot that
  knows the roster and leave data (answer questions, draft emails/announcements);
  employees get a helper scoped to their own info.

The assistant never asks a user to paste a key. It gets the key in one of two
ways:

> **Recommended — server key (secret, works on every device incl. mobile):**
> Deploy to Vercel. A serverless function at `api/ai.js` holds the key and the
> browser calls `/api/ai`. Set **one env var** in Vercel → Settings →
> Environment Variables: **`OPENROUTER_API_KEY=sk-or-v1-...`** (no `VITE_`
> prefix — this keeps it off the client), then redeploy. Now AI works on all
> devices with no prompt and the key is never exposed in the browser.
>
> **Local dev / no server:**
> - Vite dev: put `VITE_OPENROUTER_API_KEY=sk-or-v1-...` in `.env`, restart
>   `npm run dev` (calls OpenRouter directly from the browser).
> - `standalone.html`: paste the key into `EMBEDDED_OPENROUTER_KEY = "..."` near
>   the top of the `<script>`, or host it alongside the `api/ai.js` function so
>   it uses `/api/ai`.

If no key is configured anywhere, the assistant opens normally and only shows a
friendly error when a message is sent — users are never asked to enter a key.
>
> Use a full OpenRouter key that starts with `sk-or-v1-` (openrouter.ai → Keys) —
> a bare token triggers a "Missing Authentication header" error. Vite inlines
> `VITE_*` into the browser bundle, so these keys are not truly secret; for
> production, proxy OpenRouter through the backend (planned phase).

## Announcements & Employee Home

- **HR → Announcements**: post company updates (info / positive / important tone);
  they appear for everyone and on the dashboard.
- **Employee → Home**: a personalised landing — greeting hero, quick actions,
  announcements, who's out today, and your leave summary.

## Deploy (get a live URL)

The repo includes `vercel.json` (SPA rewrites). On [vercel.com](https://vercel.com):
import the repo → it auto-detects Vite (build `npm run build`, output `dist`) →
Deploy. Add `VITE_OPENROUTER_API_KEY` as an environment variable to enable the AI
assistant. Any static host works too (build locally with `npm run build` and
serve `dist/`).

## End-to-end tests (Playwright)

```bash
npm install
npx playwright install   # one-time: download the browser binaries
npm run test:e2e         # runs the suite (auto-starts the dev server)
npm run test:e2e:ui      # watch/debug mode
```

The suite (`tests/e2e/hr.spec.ts`) covers: login redirect, HR dashboard render,
employee cards visible, registering a new employee with credentials, viewing /
resetting a person's login access, employee-only access to their own profile
(and being blocked from HR routes), and sign-out.
