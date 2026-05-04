# Codex Handoff

## What Has Been Fixed

- Kept Prisma as the data layer and prepared the app for Supabase PostgreSQL production deployment.
- Fixed local SQLite database configuration by using `DATABASE_URL="file:../db/custom.db"`.
- Fixed Windows build failure by replacing shell `cp` usage with `scripts/copy-standalone-assets.mjs`.
- Added `build:vercel` to generate Prisma Client from the PostgreSQL schema before Vercel builds.
- Made production JWT secret required instead of silently using an unsafe fallback.
- Fixed admin/CLI role routing race:
  - Login explicitly selects `role` from the database.
  - JWT includes `id`, `userId`, `role`, and `employeeId`.
  - Frontend waits for auth hydration before deciding dashboard.
  - Unknown role no longer defaults to CLI.
- Fixed `/api/upload`:
  - Uses server-side Supabase client.
  - Uploads to Supabase Storage bucket `uploads`.
  - Normalizes `SUPABASE_URL` so `/rest/v1/` values do not break Storage URLs.
  - Returns `{ success, path, url }`.
  - No local disk fallback.
- Implemented internal in-app reminders only:
  - Admin can create reminders for one CLI or all active CLIs.
  - CLI can acknowledge reminders.
  - Admin can view reminder status.
  - SMS/email/app notification fields exist as placeholders only.
- Added initial admin seed script for production setup.

## Current Architecture

- Framework: Next.js App Router.
- Frontend: React client components with Zustand auth persistence.
- Backend: Next.js API routes under `src/app/api`.
- Database: Prisma ORM.
- Local database: SQLite at `db/custom.db`.
- Production database: Supabase PostgreSQL using `prisma/schema.postgresql.prisma`.
- Auth: custom JWT auth, not NextAuth.
- File uploads: Supabase Storage bucket named `uploads`.
- Reminders: database-backed in-app reminders only, no external providers.

## Environment Variables Needed

Local development:

```env
DATABASE_URL="file:../db/custom.db"
JWT_SECRET="cli-monitoring-local-dev-secret-change-before-production"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY"
SUPABASE_STORAGE_BUCKET="uploads"
```

Production on Vercel:

```env
DATABASE_URL="postgresql://...pooler.supabase.com:6543/postgres?pgbouncer=true&connect_timeout=15"
DIRECT_URL="postgresql://postgres:...@db.YOUR_PROJECT.supabase.co:5432/postgres"
JWT_SECRET="long-random-secret-at-least-32-characters"
NEXT_PUBLIC_APP_URL="https://your-vercel-app.vercel.app"
SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY"
SUPABASE_STORAGE_BUCKET="uploads"
ADMIN_EMPLOYEE_ID="ADMIN001"
ADMIN_PASSWORD="strong-initial-admin-password"
ADMIN_NAME="System Admin"
ADMIN_PHONE="0000000000"
```

Important: `SUPABASE_URL` may currently work even if it includes `/rest/v1/` because the upload route normalizes it, but the preferred value is the project origin only.

## Remaining Tasks

- Run real browser QA for:
  - Admin login routes to admin dashboard.
  - CLI login routes to CLI dashboard.
  - Uploading counseling photo.
  - Creating a reminder for one CLI.
  - Creating reminders for all CLIs.
  - CLI acknowledging a reminder.
- Push PostgreSQL schema to Supabase production using `npm run db:push:pg`.
- Seed first production admin using `npm run db:seed:admin`.
- Review and possibly migrate existing old local reminder rows whose status may still be `sent`.
- Decide whether to remove or update old dev metadata references to legacy reminder field names.
- Address dependency audit findings carefully, avoiding forced breaking upgrades unless scheduled.
- Consider adding automated tests for auth routing and reminders.

## Deployment Plan

1. Create Supabase project.
2. Create Supabase Storage bucket named `uploads`.
3. Ensure the bucket is public if uploaded counseling images should render directly from public URLs.
4. Add all production environment variables in Vercel.
5. From local machine, push PostgreSQL schema:

```powershell
$env:DATABASE_URL="YOUR_SUPABASE_POOLER_URL"
$env:DIRECT_URL="YOUR_SUPABASE_DIRECT_URL"
npm run db:push:pg
```

6. Seed initial admin:

```powershell
$env:DATABASE_URL="YOUR_SUPABASE_POOLER_URL"
$env:ADMIN_EMPLOYEE_ID="ADMIN001"
$env:ADMIN_PASSWORD="YOUR_STRONG_PASSWORD"
npm run db:generate:pg
npm run db:seed:admin
```

7. Deploy on Vercel. `vercel.json` uses:

```bash
npm run build:vercel
```

Netlify static export is not suitable because the app uses API routes, Prisma, JWT auth, uploads, and dynamic server behavior.

## Known Risks

- `typescript.ignoreBuildErrors` is enabled in `next.config.ts`, so builds can pass despite TypeScript issues.
- `npm audit` reports unresolved or breaking-upgrade vulnerabilities, including `xlsx`.
- The project has a very dirty working tree with many pre-existing modified files and generated images.
- Some duplicate dashboard/component code appears to exist between `src/app/page.tsx` and `src/components/dashboard/*`.
- Supabase Storage upload depends on a valid service role key and public bucket policy.
- Existing old reminder rows may have legacy status values such as `sent`; new UI expects `pending`, `acknowledged`, or `completed`.
- Prisma local client generation on Windows can fail if project Node processes are running and locking the query engine DLL.

## Commands That Currently Pass

```powershell
npm install
npx prisma db push
npx prisma generate
npm run build
npm run build:vercel
```

Notes:
- `npm run build:vercel` was verified with PostgreSQL-style placeholder env vars.
- `/api/upload` smoke test succeeded and returned a Supabase public URL.
- Admin login smoke test confirmed `ADMIN001` returns role `ADMIN` and JWT includes role.

## Important Files Changed

- `package.json`
- `package-lock.json`
- `.env`
- `.env.example`
- `vercel.json`
- `next.config.ts` was inspected, not intentionally redesigned.
- `prisma/schema.prisma`
- `prisma/schema.postgresql.prisma`
- `src/lib/auth.ts`
- `src/lib/api.ts`
- `src/store/auth.ts`
- `src/app/page.tsx`
- `src/app/api/auth/login/route.ts`
- `src/app/api/upload/route.ts`
- `src/app/api/admin/remind/route.ts`
- `src/app/api/reminders/received/route.ts`
- `src/app/api/admin/backup/route.ts`
- `scripts/copy-standalone-assets.mjs`
- `scripts/seed-admin.mjs`
