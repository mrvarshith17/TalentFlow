# TalentFlow

A front-end only mini hiring platform built with React + Vite + Tailwind. It simulates a backend via MSW (Mock Service Worker) and persists data locally with IndexedDB.

## Features
- Jobs board: pagination, filtering, create/edit, archive/unarchive, drag-and-drop reorder (optimistic + rollback)
- Candidates: virtualized list (1000+), search, stage filter, kanban board with drag-and-drop, profile timeline and notes with @mentions
- Assessments: per-job builder (sections + questions), live preview, validation, and local submission storage
- Local persistence using IndexedDB; MSW acts as a network layer and writes through to IndexedDB

## Mock API
MSW handlers respond to these routes:
- GET /jobs?search=&status=&page=&pageSize=&sort=&tags=
- POST /jobs
- PATCH /jobs/:id
- PATCH /jobs/:id/reorder
- GET /candidates?search=&stage=&page=&pageSize=
- POST /candidates
- PATCH /candidates/:id
- GET /candidates/:id/timeline
- GET /assessments/:jobId
- PUT /assessments/:jobId
- POST /assessments/:jobId/submit

Latency is 200–1200ms; write endpoints fail ~8% to test optimistic rollbacks.

## Auth (Local Only)
Admin access gates management pages. This is purely local for demo purposes.
- Default admin credentials:
  - Email: admin@talentflow.dev
  - Password: admin123
- You may also sign up locally on the Login page; credentials are stored in `localStorage`.

## Development
- pnpm dev — start Vite + Express (MSW runs in the browser)
- pnpm build — production build

All data is seeded on first run (25 jobs, 1000 candidates, 3 assessments) and stored in IndexedDB, restored on refresh.
