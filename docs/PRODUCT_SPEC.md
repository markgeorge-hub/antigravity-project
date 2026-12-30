# CivicPulse Product Specification
**Owner:** Agent 2 — Product Manager  
**Reviewed by:** Agent 1 — CTO

## 1. Product Vision
CivicPulse is an intelligent civic infrastructure reporting and management platform connecting **Citizens**, **Maintenance Teams**, and **Administrators** in a closed-loop operational workflow.

## 2. User Roles & Capabilities
1. **CITIZEN**
   - Register, log in, and manage session securely.
   - Submit infrastructure reports with title, description, photo upload, GPS coordinates / interactive map pin, and street address.
   - Receive automatic AI category suggestion, severity/urgency assessment, and duplicate warning.
   - Track submitted reports with full status timeline and updates.
   - View nearby reported problems on an interactive map.
   - Receive in-app notifications on status transitions.

2. **STAFF (Maintenance)**
   - View Staff Dashboard with assigned task queue, priority badges, and SLA indicators.
   - View assigned incidents on an interactive map.
   - Inspect full incident details, citizen photo, and AI triage notes.
   - Update task status (`IN_PROGRESS`, `COMPLETED_PENDING_VERIFICATION`), add field notes, and upload completion verification photographs.

3. **ADMIN (Operations & Administration)**
   - View Operations Dashboard with KPIs, category distribution, status breakdown, SLA/resolution metrics, and geographic hotspot concentrations.
   - Browse, filter, and search all reported incidents on list + interactive map views.
   - Assign/reassign tasks to maintenance staff and override priority/severity.
   - Flag or merge duplicate reports.
   - Verify completion photographs and close incidents (`RESOLVED` / `CLOSED`) or return to staff (`IN_PROGRESS`).
   - Manage staff and citizen accounts, roles, and active status.

## 3. Core End-to-End User Journeys (Acceptance Criteria)
- **JOURNEY A:** Citizen registers -> submits report with photo & location -> AI classifies & checks duplicates -> receives confirmation -> tracks progress & notifications.
- **JOURNEY B:** Administrator logs in -> reviews new report & AI insights -> assigns maintenance staff -> monitors progress.
- **JOURNEY C:** Staff logs in -> receives assigned task -> updates status to In Progress -> adds field notes -> uploads completion photo & submits for verification.
- **JOURNEY D:** Administrator reviews completion photo -> verifies & closes incident -> analytics & citizen notifications update.

## 4. Definition of Done
A feature is complete only when: UI exists, backend API works, database persistence works, Zod validation works, RBAC permissions are enforced, error/loading/empty states are handled, and automated tests pass.
