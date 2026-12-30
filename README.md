# CivicPulse — AI-Powered Infrastructure Management Platform

CivicPulse is a production-grade civic infrastructure reporting, triage, field maintenance, and municipal operations platform built with Next.js, TypeScript, Tailwind CSS, Prisma, and OpenStreetMap/Leaflet.

## Key Features
- **Citizen Portal (`/citizen`, `/citizen/report`):** Register/login, submit infrastructure reports with photo uploads, GPS / interactive map pin selection, automatic AI categorization & duplicate detection, real-time status tracking, and notifications.
- **Maintenance Staff Console (`/staff`):** View assigned tasks on a list and interactive map, update repair status (`IN_PROGRESS`, `COMPLETED_PENDING_VERIFICATION`), add field notes, and upload completion verification photographs.
- **Operations Administration Center (`/admin`):** KPI dashboard, incident filtering & search, staff dispatch, priority/severity overrides, completion photo verification & closure, AI geographic hotspot clustering, analytics, and user/staff management.
- **AI Intelligence Layer (`src/lib/ai.ts`):** Uses OpenAI (`OPENAI_API_KEY`) when configured, with a transparent deterministic NLP + Haversine geospatial duplicate detection + grid hotspot clustering fallback when external keys are absent.

## Architecture & Database Note
- **Local / Verification:** Uses SQLite (`prisma/schema.prisma`) via Prisma ORM for zero-dependency relational persistence, migrations, and end-to-end testing.
- **Production / Docker:** Uses PostgreSQL 16 (`prisma/schema.postgres.prisma` + `docker-compose.yml`).

## Quick Start (Local)
```bash
npm install --legacy-peer-deps
cp .env.example .env
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo Accounts (Password: `CivicPulse123!`)
- **Citizen:** `alex.citizen@example.com`
- **Maintenance Staff:** `marcus.roads@civicpulse.gov`
- **Operations Admin:** `admin@civicpulse.gov`

## Running Tests
```bash
npx vitest run
npx playwright install chromium
npx playwright test
```

## Docker Deployment (PostgreSQL + App)
```bash
docker compose up --build -d
```

## Documentation
- [Product Specification](docs/PRODUCT_SPEC.md)
- [Technical Architecture](docs/ARCHITECTURE.md)
- [API Contracts](docs/API_CONTRACTS.md)
- [Market Research](docs/MARKET_RESEARCH.md)
- [Security Assessment](docs/SECURITY_ASSESSMENT.md)
- [Performance Report](docs/PERFORMANCE_REPORT.md)
- [15-Agent Task Board](docs/TASK_BOARD.md)
