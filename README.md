# Creator Desk

**Your creator business, organised.**

Creator Desk is a multi-tenant Creator CRM & Brand Collaboration Management SaaS built for both individual content creators and talent agencies.

## Architecture (Phase 1)

| Layer | Technology |
| --- | --- |
| Monorepo | npm workspaces |
| Mobile App | React Native + Expo Router + TypeScript + TanStack Query (`apps/mobile`) |
| Backend API | NestJS + TypeScript + Swagger OpenAPI (`services/api`) |
| Database | Cloud PostgreSQL (Supabase or Neon) + Prisma (`packages/database`) |
| Shared Types | TypeScript package (`packages/shared`) |
| Queues (Phase 3+) | Redis + BullMQ (`docker-compose.yml`) |

## Quick Start (with Supabase or Neon)

1. **Create your `.env` file**
   ```bash
   cp .env.example .env
   ```
   Paste your **Supabase** or **Neon** connection strings into `.env`:
   - `DATABASE_URL`: Pooled connection string (e.g., Supabase port `6543` with `?pgbouncer=true`, or Neon `-pooler` host).
   - `DIRECT_URL`: Direct connection string (port `5432`) used by Prisma migrations.
   - Generate strong secrets for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`:
     ```bash
     node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
     ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Generate Prisma client & push/migrate schema to your cloud DB**
   ```bash
   npm run db:generate
   npm run db:migrate -- --name init
   ```

4. **Start the NestJS API**
   ```bash
   npm run dev:api
   ```
   - API base URL: `http://localhost:3000/api/v1`
   - Interactive Swagger docs: `http://localhost:3000/api/docs`

5. **Start the Expo Mobile App**
   ```bash
   npm run dev:mobile
   ```
   > Tip: When testing on a physical phone via Expo Go, set `EXPO_PUBLIC_API_URL="http://<YOUR_MAC_LAN_IP>:3000/api/v1"` in `.env`. You can also tap **Preview Dashboard (Demo Mode)** on the login screen to explore the UI immediately.

## Phase 1 Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Health check |
| `POST` | `/api/v1/auth/register` | Register creator or agency account + default workspace |
| `POST` | `/api/v1/auth/login` | Sign in with email & password |
| `POST` | `/api/v1/auth/refresh` | Rotate refresh token (with token-family reuse detection) |
| `POST` | `/api/v1/auth/logout` | Revoke refresh token |
| `GET` | `/api/v1/auth/me` | Get authenticated user & workspaces |
| `GET` | `/api/v1/workspaces` | List user's workspaces |
| `POST` | `/api/v1/workspaces` | Create a new Creator or Agency workspace |
| `GET` | `/api/v1/workspaces/:workspaceId` | Get workspace details, members, and creator profiles |
| `GET` | `/api/v1/workspaces/:workspaceId/creator-profiles` | List creator profiles in a workspace |
| `POST` | `/api/v1/workspaces/:workspaceId/creator-profiles` | Add a creator profile (Owner/Admin/Manager) |
