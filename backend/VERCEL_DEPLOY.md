# Vercel Deployment

## Required Environment Variables

Add these in **Vercel Dashboard → Project → Settings → Environment Variables**:

| Variable | Description |
|----------|-------------|
| `SUPABASE_URL` | Your Supabase project URL (e.g. `https://xxx.supabase.co`) |
| `SUPABASE_ANON_KEY` | Your Supabase anon/public key from Dashboard → API |
| `DATABASE_URL` | Supabase Postgres connection string from Settings → Database → Connection string → URI. Optional — enables automatic migrations during build. |
| `ALLOWED_ORIGINS` | Comma-separated frontend origins (e.g. `https://stockwisefrontend-nine.vercel.app`) |

Without `SUPABASE_URL` and `SUPABASE_ANON_KEY`, auth routes fail on cold start and return **405 Method Not Allowed**.
Without `DATABASE_URL`, deploy-time migrations are skipped (build continues). Run `npm run migrate:all` locally or via Supabase SQL Editor first, or add `DATABASE_URL` in Vercel if you want migrations to run on each build.

### Optional: Enable Migrations on Vercel Build

To run migrations automatically during deploy:

1. Open **Vercel Dashboard → backend project → Settings → Environment Variables**.
2. Add variable name `DATABASE_URL`.
3. In Supabase, open **Project Settings → Database → Connection string → URI** and copy the pooled Postgres URI.
4. Paste it as the value, replacing the password placeholder with the real database password.
5. Select the environments that deploy this backend, usually **Production**, **Preview**, and **Development**.
6. Click **Save**, then redeploy.

Do not commit `DATABASE_URL` to the repo or put it in any frontend environment file.

## Project Configuration

- **Root Directory**: Set to `backend` if deploying from a monorepo
- **Framework Preset**: Next.js
- **Build Command**: `npm run build` (default)
- **Output Directory**: `.next` (default)

## Automatic Database Migrations

When `DATABASE_URL` is set in Vercel, deployments run database migrations before `next build`:

```bash
npm run build
# runs: npm run migrate:deploy && next build
```

`migrate:deploy` runs `database/migrate-all.sql` only when Vercel sets `VERCEL=1` and `DATABASE_URL` is present. If `DATABASE_URL` is missing, migrations are skipped with a warning and the build continues. Local builds skip migration by default so `npm run build` does not mutate your database on a developer machine.

The migration SQL is idempotent and safe to run on repeated deployments. The runner also uses a Postgres advisory lock so overlapping Vercel builds do not apply the migration at the same time.

### Verify a Deployment

In the Vercel deployment build logs, look for either a successful migration:

```text
[migrate:deploy] Running database migrations before build
✅ Migration script executed successfully
🎉 Migration successful! All database objects created.
```

or a skip when `DATABASE_URL` is not set:

```text
[migrate:deploy] DATABASE_URL is not set — skipping migrations
```

Then test a deployed API route:

```bash
curl https://your-backend.vercel.app/api/health
curl https://your-backend.vercel.app/api/suppliers
```

### Manual Fallback

If Vercel cannot connect to the database, run the same migration locally:

```bash
cd backend
DATABASE_URL="postgresql://..." npm run migrate:all
```

Or copy `backend/database/migrate-all.sql` into the Supabase SQL Editor and run it there.

### Optional Controls

- Set `STOCKWISE_SKIP_MIGRATIONS=true` in Vercel only if you need to temporarily deploy without running migrations.
- Set `STOCKWISE_RUN_MIGRATIONS=true` locally to make `npm run migrate:deploy` run outside Vercel.

## 405 on POST? Checklist

1. **Env vars** – `SUPABASE_URL` and `SUPABASE_ANON_KEY` must be set in Vercel (`DATABASE_URL` only if you want migrate-on-deploy)
2. **Redeploy** – After adding env vars, trigger a new deployment
3. **Functions tab** – In the deployment, open "Functions" and check for errors in the logs
4. **Root Directory** – If the repo root has both frontend and backend, set Root Directory to `backend`

## After Adding Env Vars

Redeploy the project for the new variables to take effect.
