# Creator Desk — Product Requirements & Roadmap

## Locked Decisions

- **Audience:** Multi-tenant SaaS supporting both individual creators (`CREATOR`) and talent agencies (`AGENCY`).
- **Platform:** Dedicated mobile app (iOS + Android) built with React Native + Expo.
- **Visual Direction:** Bold, colourful, modern creator-focused aesthetic.
- **Backend:** NestJS + PostgreSQL (Supabase / Neon) + Prisma.
- **Defaults:** Currency `INR`, Timezone `Asia/Kolkata`.
- **Financial Precision:** All monetary columns use `NUMERIC(14,2)`; cash revenue is calculated strictly from confirmed `payment_transactions` and kept separate from barter product value.

## Delivery Roadmap

1. **Sprint 1 — Foundation (Completed in Phase 1):** Monorepo, full multi-tenant Prisma schema, JWT auth with refresh-token rotation, Creator & Agency workspaces, tenant-scoped `WorkspaceGuard`, Swagger docs, and Expo mobile starter with Login, Register, Workspace Switcher, and Dashboard.
2. **Sprint 2 — Brand CRM:** Brands & Brand Contacts CRUD, search, filters, relationship status.
3. **Sprint 3 — Collaboration Engine:** Collaborations CRUD, pipeline stages, Deliverables management, Activity logs.
4. **Sprint 4 — Finance:** Payments, partial payment transactions, Invoices & PDF generation, TDS/GST, Earnings dashboard.
5. **Sprint 5 — Tasks & Smart Reminders:** Follow-ups, Tasks, BullMQ + Redis workers, Expo Push Notifications, Email reminders.
6. **Sprint 6 — Advanced Management:** Content Calendar, Usage Rights expiry alerts, PR & Barter tracking, Document uploads (S3).
7. **Sprint 7 — Integrations & AI:** Gmail OAuth, Google Calendar sync, workspace-scoped AI Assistant.
8. **Sprint 8 — Launch Prep:** PostgreSQL Row-Level Security (RLS), automated tests, analytics, App Store & Play Store builds.
