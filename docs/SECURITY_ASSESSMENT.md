# CivicPulse Security Assessment
**Owner:** Agent 11 — Cybersecurity Engineer

## Controls Implemented & Verified
1. **Authentication & Password Hashing:** Passwords hashed with `bcryptjs` (cost factor 10). Sessions use 256-bit random tokens hashed via HMAC-SHA256 (`SESSION_SECRET`) stored in the `Session` database table and delivered via `HttpOnly`, `SameSite=Lax` cookies.
2. **Role-Based Access Control (RBAC):**
   - `CITIZEN`: Can register, submit reports, view reports, and receive notifications. Blocked (`403 FORBIDDEN`) from `PATCH /api/reports/[id]`, `/api/admin/*`, and `/api/ai/hotspots`.
   - `STAFF`: Can update only reports assigned to them (`assignedToId === user.id`) and only to `IN_PROGRESS` or `COMPLETED_PENDING_VERIFICATION`. Blocked from reassigning tasks or changing priority/severity.
   - `ADMIN`: Full triage, assignment, completion verification, analytics, and user management access.
3. **Input Validation & XSS Prevention:** All API payloads validated with Zod (`src/lib/validation.ts`). `photoUrl` and `completionPhotoUrl` strictly restricted to `/uploads/` or `https://` prefixes, blocking `javascript:` / `data:` URI injection.
4. **Secure File Uploads:** `/api/uploads` enforces authentication, a 5MB size cap, magic-byte inspection (`JPEG`, `PNG`, `WebP`), and randomized UUID filenames.
5. **ORM Parameterization:** All database queries use Prisma ORM parameterized queries, preventing SQL injection.
