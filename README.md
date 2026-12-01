# CodeOrigin.AI — HR Console
# CodeOrigin.AI — HR Console

An HR registration & tracking application for **CodeOrigin.AI**. HR signs in and
registers, searches, filters and tracks **employees** and **interns**, with a live
dashboard of headcount, departments and workforce status.

## ▶ Fastest way to see it: `standalone.html` (no install)

Open **`standalone.html`** directly in any modern browser — just double-click the
file, or host it anywhere static. It's a single, self-contained build (React +
Tailwind loaded from a CDN) with the **full app and the 2026 dark/glass design**:
login, dashboard, employees, interns, departments, register forms, 3D-tilt cards
and local persistence. No `npm install`, no dev server, no tooling required.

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
