#!/usr/bin/env node
/**
 * Deployment-time migration guard.
 *
 * Vercel sets VERCEL=1 during builds. Local builds skip this script unless
 * STOCKWISE_RUN_MIGRATIONS=true is set explicitly.
 *
 * If DATABASE_URL is missing, migrations are skipped (exit 0) so the build
 * can continue when schema was already applied locally or via SQL Editor.
 * The build only fails when DATABASE_URL is set and the migration itself fails.
 */
const isVercelBuild = process.env.VERCEL === '1'
const isExplicitlyEnabled = process.env.STOCKWISE_RUN_MIGRATIONS === 'true'
const isDisabled = process.env.STOCKWISE_SKIP_MIGRATIONS === 'true'

async function main() {
  if (isDisabled) {
    console.log('[migrate:deploy] Skipping migrations because STOCKWISE_SKIP_MIGRATIONS=true')
    return
  }

  if (!isVercelBuild && !isExplicitlyEnabled) {
    console.log('[migrate:deploy] Skipping migrations outside Vercel build')
    console.log('[migrate:deploy] Set STOCKWISE_RUN_MIGRATIONS=true to run this locally')
    return
  }

  if (!process.env.DATABASE_URL) {
    console.warn('[migrate:deploy] DATABASE_URL is not set — skipping migrations')
    console.warn('[migrate:deploy] Run migrations locally (npm run migrate:all) or via Supabase SQL Editor,')
    console.warn('[migrate:deploy] or set DATABASE_URL in Vercel Project Settings → Environment Variables')
    return
  }

  console.log('[migrate:deploy] Running database migrations before build')
  const runMigrations = require('./migrate-all')
  await runMigrations()
}

main().catch((err) => {
  console.error('[migrate:deploy] Migration step failed')
  console.error(err)
  process.exit(1)
})
