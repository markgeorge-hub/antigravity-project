# CivicPulse API Contracts
**Owners:** Agent 7 (Backend Architect) & Agent 9 (Database Engineer)

## 1. Authentication & Session (`/api/auth/*`)
- `POST /api/auth/register` — Register a new `CITIZEN` user (`name`, `email`, `password`, `phone?`). Sets `HttpOnly` session cookie.
- `POST /api/auth/login` — Authenticate (`email`, `password`). Sets `HttpOnly` session cookie.
- `POST /api/auth/logout` — Revoke current session in DB and clear cookie.
- `GET /api/auth/me` — Return current authenticated user (`id`, `name`, `email`, `role`, `department`, `active`).

## 2. File Uploads (`/api/uploads`)
- `POST /api/uploads` — Authenticated `multipart/form-data` upload (`file`). Validates size <= 5MB, MIME type (`image/jpeg`, `image/png`, `image/webp`), and magic bytes. Stores under `public/uploads/<uuid>.<ext>` and returns `{ url }`.

## 3. AI Triage & Intelligence (`/api/ai/*`)
- `POST /api/ai/analyze` — Authenticated endpoint taking `{ title, description, latitude?, longitude?, imageUrl? }`. Returns `{ category, confidence, severity, urgencyScore, suggestedPriority, reasoning, source: "openai" | "heuristic", potentialDuplicates: [...] }`.
- `GET /api/ai/hotspots` — Admin/Staff endpoint returning clustered geographic concentrations of open incidents.

## 4. Infrastructure Reports (`/api/reports/*`)
- `GET /api/reports` — List reports with role-based scoping & filters (`status`, `category`, `severity`, `priority`, `assignedToId`, `mine=true`, `search`, `page`, `limit`).
- `POST /api/reports` — Citizen/Admin creates a report (`title`, `description`, `category?`, `latitude`, `longitude`, `address`, `photoUrl?`). Runs AI analysis if category omitted, checks duplicates, creates initial `StatusHistory`, and notifies Admins.
- `GET /api/reports/[id]` — Get full report details, status history, task notes, completion evidence, and duplicate references.
- `PATCH /api/reports/[id]` — Role-gated updates:
  - `ADMIN`: assign `assignedToId`, update `priority`, `severity`, `status` (including `RESOLVED`/`CLOSED` verification or rejecting back to `IN_PROGRESS`), `duplicateOfId`.
  - `STAFF`: update `status` (`IN_PROGRESS`, `COMPLETED_PENDING_VERIFICATION`) on assigned reports, add `completionPhotoUrl` and `completionNotes`.

## 5. Notifications (`/api/notifications`)
- `GET /api/notifications` — List current user's notifications (`unreadCount`, `items`).
- `PATCH /api/notifications` — Mark notification(s) as read (`id` or `all: true`).

## 6. Administration & Analytics (`/api/admin/*`)
- `GET /api/admin/analytics` — Admin-only operational KPIs (total, open, resolved, avg resolution hours, by category, by status, by priority, staff workload, hotspots).
- `GET /api/admin/users` — Admin-only list of users (filterable by `role`).
- `POST /api/admin/users` — Admin-only create staff/admin user.
- `PATCH /api/admin/users/[id]` — Admin-only update user `role`, `department`, or `active` status.

## 7. Health Check (`/api/health`)
- `GET /api/health` — Database connectivity & system status check.
