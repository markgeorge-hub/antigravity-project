# CivicPulse Performance & Reliability Report
**Owner:** Agent 14 — Performance and Reliability Engineer

## Optimizations Implemented
1. **Database Indexing:** Composite and single-column indexes on `Report` (`status`, `category`, `priority`, `reporterId`, `assignedToId`, `createdAt`, `[latitude, longitude]`), `Session` (`userId`, `expiresAt`), `StatusHistory` (`[reportId, createdAt]`), and `Notification` (`[userId, read, createdAt]`).
2. **Pagination & Query Limits:** `GET /api/reports` enforces bounded pagination (`limit <= 100`, default 30) and selective `include` projections to avoid over-fetching password hashes or full history arrays in list views.
3. **Client Map Code-Splitting:** Leaflet is loaded dynamically (`ssr: false`) via `DynamicCivicMap.tsx` with a skeleton loader so initial page hydration remains fast and SSR-safe.
4. **Resilient AI Boundary:** `analyzeInfrastructureIssue` gracefully falls back to the deterministic local NLP heuristic engine if `OPENAI_API_KEY` is missing, rate-limited, or times out.
5. **Health Endpoint:** `/api/health` performs a live `SELECT 1` database check for container orchestration and uptime probes.
