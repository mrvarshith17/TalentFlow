# TalentFlow

A front‑end mini hiring platform built with React + Vite + Tailwind. It simulates a backend via MSW and persists data in IndexedDB. Includes Jobs, Candidates, and an Assessment Builder with numbered questions, validation, and conditional visibility (Always visible or If Qx = value).

## Live Demo
- Production: https://majestic-trifle-2d5cf3.netlify.app/

## Setup (VS Code)
Prerequisites: Node 18+ and pnpm.

1) Open the project folder in VS Code
2) Install deps
```bash
pnpm install
```
3) Start dev server (Vite + Express)
```bash
pnpm dev
```
4) Visit http://localhost:8080 and log in
- Email: admin@talentflow.dev
- Password: admin123

Build/preview production locally:
```bash
pnpm build
pnpm start
```

## Architecture
- Frontend
  - React 18 + TypeScript, Vite build (outDir: `dist/spa`, dev port 8080)
  - UI: Tailwind + shadcn/ui
  - Routing: React Router (client/App.tsx)
  - Data: TanStack Query for async/cache, Zod for validation helpers
- Mocked Backend & Persistence
  - MSW (client/mocks/*) intercepts requests and writes through to IndexedDB (client/lib/idb.ts)
  - Seed data on first run (client/lib/seed.ts)
- Dev server
  - Vite plugin mounts an Express app (server/index.ts via `createServer`) during `pnpm dev`
- Netlify production
  - `netlify/functions/api.ts` wraps Express with serverless-http
  - `netlify.toml` builds SPA (`npm run build:client`) and serves from `dist/spa`, proxies `/api/*` to the function

### Key Features
- Jobs board: pagination, filters, create/edit, archive/unarchive, DnD reorder with optimistic updates + rollback
- Candidates: virtualized list, kanban board, timeline/notes
- Assessments (client/pages/Assessments.tsx)
  - Sections with questions typed as a discriminated union
  - Numbered questions (Q1, Q2, …) displayed in Builder and Live Preview
  - Validation: required, max length, numeric min/max
  - Conditional logic: "Always visible" or "If" → pick previous question number and value/option; only earlier questions are offered (prevents cycles)

## Technical Decisions
- pnpm for speed and lockfile determinism
- MSW + IndexedDB for fully local, repeatable demo data without a real backend
- React Query for cache, retries, and optimistic UX (notably job reorder)
- Discriminated union for Question types for strong typing and safe rendering
- Limiting conditions to equals and to previous questions avoids circular dependencies and keeps runtime logic simple and predictable
- Vite dev server port 8080 and fs.allow of project root to avoid Windows allow‑list issues

## Project Layout (high level)
- client/
  - pages/: routes like Index, Jobs, Candidates, Assessments
  - features/: domain UIs (e.g., jobs board)
  - api/: fakeApi.ts (talks to MSW/IDB)
  - lib/: auth, idb, seed, utils
  - mocks/: MSW handlers/browser startup
  - components/ui/: shadcn/ui primitives
- server/: Express app (mounted in dev, wrapped for Netlify function)
- shared/: shared types/utilities

## Deployments
### Netlify (pre‑configured)
- Connect repo to Netlify or use the MCP integration
- Build command: `npm run build:client`
- Publish directory: `dist/spa`
- Functions: `netlify/functions`
- Redirect: `/api/*` → serverless function

### Vercel (optional)
- Install: `pnpm install`
- Build Command: `pnpm build`
- Output Directory: `dist/spa`

## Known Issues & Troubleshooting
- 403 Restricted (Vite fs allow‑list)
  - Cause: opening `index.html` directly or path outside allowed roots on Windows
  - Fix: run `pnpm dev` and open http://localhost:8080. The config also allows project root via `server.fs.allow = ["./", "./client", "./shared"]`.
- "Query data cannot be undefined"
  - Ensure query functions return a value (use `null` instead of `undefined` when not found). Fake API handlers follow this rule.
- MSW not active
  - MSW starts in the browser; ensure the app loads from the dev server or deployed site (not from filesystem). Clear site data if seed didn’t run.

## Testing & Quality
- Unit tests: `pnpm test` (vitest)
- Type safety: `pnpm typecheck`
- Formatting: `pnpm format.fix`

## Security & Privacy
- Demo‑only auth stored in localStorage; do not use in production
- No secrets required; avoid committing any environment variables

## Accessibility & Performance
- Keyboard‑friendly controls, color‑contrast via Tailwind theme
- Lazy data loading via React Query; virtualized lists for large datasets
