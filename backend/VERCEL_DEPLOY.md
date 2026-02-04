# Vercel Deployment

## Required Environment Variables

Add these in **Vercel Dashboard → Project → Settings → Environment Variables**:

| Variable | Description |
|----------|-------------|
| `SUPABASE_URL` | Your Supabase project URL (e.g. `https://xxx.supabase.co`) |
| `SUPABASE_ANON_KEY` | Your Supabase anon/public key from Dashboard → API |
| `ALLOWED_ORIGINS` | Comma-separated frontend origins (e.g. `https://stockwisefrontend-nine.vercel.app`) |

Without `SUPABASE_URL` and `SUPABASE_ANON_KEY`, auth routes fail on cold start and return **405 Method Not Allowed**.

## Project Configuration

- **Root Directory**: Set to `backend` if deploying from a monorepo
- **Framework Preset**: Next.js
- **Build Command**: `npm run build` (default)
- **Output Directory**: `.next` (default)

## 405 on POST? Checklist

1. **Env vars** – `SUPABASE_URL` and `SUPABASE_ANON_KEY` must be set in Vercel
2. **Redeploy** – After adding env vars, trigger a new deployment
3. **Functions tab** – In the deployment, open "Functions" and check for errors in the logs
4. **Root Directory** – If the repo root has both frontend and backend, set Root Directory to `backend`

## After Adding Env Vars

Redeploy the project for the new variables to take effect.
