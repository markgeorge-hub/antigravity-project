# CivicPulse Technical Architecture
**Owner:** Agent 1 — Chief Technology Officer  
**Contributors:** Agents 5, 7, 9, 10, 11, 13

## 1. Technology Stack
- **Frontend & Backend:** Next.js (App Router) + TypeScript (`src/app/**` + `src/app/api/**`)
- **Styling & Design System:** Tailwind CSS + custom accessible UI component primitives (`Button`, `Badge`, `Card`, `Input`, `Select`, `Modal`, `Toast`)
- **Database & ORM:** Prisma ORM.
  - **Local / Verification Environment:** SQLite (`prisma/schema.prisma`) — *Documented technical decision:* Docker and PostgreSQL are not installed in the local execution environment; using SQLite locally enables real relational persistence, migrations, foreign keys, and full E2E verification without mocks.
  - **Production Environment:** PostgreSQL 16 (`prisma/schema.postgres.prisma` + `docker-compose.yml`).
- **Authentication & Security:** Session-based authentication using `bcryptjs` password hashing + HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax` session cookies (`civicpulse_session`) backed by a `Session` table in the database for instant revocation.
- **Maps:** OpenStreetMap + Leaflet (`leaflet` / `react-leaflet` loaded dynamically on client with SSR disabled).
- **File Storage:** Validated local object storage under `public/uploads/` (MIME magic-byte / header check, extension allowlist, size limit 5MB, randomized UUID filenames) behind `/api/uploads`.
- **AI Intelligence Layer:** Modular `src/lib/ai.ts` supporting:
  1. External OpenAI Vision/Text API when `OPENAI_API_KEY` is configured.
  2. Transparent deterministic heuristic & geospatial engine (keyword/context classification, severity scoring, Haversine geospatial + Jaccard text similarity duplicate detection, priority recommendation, and grid-based hotspot clustering) when external keys are absent.
- **Testing:** Vitest (unit & API integration tests) + Playwright (end-to-end browser tests across Journeys A–D).
- **Deployment:** Multi-stage `Dockerfile` + `docker-compose.yml` (App + PostgreSQL).

## 2. System Boundaries
- `src/lib/auth.ts`: Session creation, cookie verification, RBAC guards (`requireAuth`, `requireRole`).
- `src/lib/ai.ts`: Classification, severity estimation, duplicate detection, priority scoring, hotspot clustering.
- `src/lib/validation.ts`: Shared Zod schemas for all API inputs.
- `src/lib/storage.ts`: Secure file upload validation and persistence.
- `src/app/api/**`: RESTful JSON endpoints with consistent `{ error, code }` error responses and audit logging.
