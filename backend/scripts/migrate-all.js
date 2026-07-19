#!/usr/bin/env node
/**
 * Run complete database migration against Supabase.
 * Requires DATABASE_URL (from Supabase: Settings > Database > Connection string > URI)
 *
 * Usage:
 *   npm run migrate:all
 * 
 * Or:
 *   node scripts/migrate-all.js
 */

const { Client } = require('pg')
const fs = require('fs')
const path = require('path')

require('dotenv').config({ path: path.join(__dirname, '../.env.local') })
require('dotenv').config({ path: path.join(__dirname, '../.env') })

async function run() {
  const dbUrl = process.env.DATABASE_URL

  if (!dbUrl) {
    console.error('❌ Missing DATABASE_URL')
    console.error('')
    console.error('Get it from Supabase Dashboard:')
    console.error('  1. Go to https://supabase.com/dashboard')
    console.error('  2. Select your project')
    console.error('  3. Settings > Database')
    console.error('  4. Connection string > URI')
    console.error('  5. Copy the connection string')
    console.error('')
    console.error('Add to backend/.env.local:')
    console.error('  DATABASE_URL=postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres')
    console.error('')
    console.error('Alternatively, run the SQL script manually:')
    console.error('  1. Open backend/database/migrate-all.sql')
    console.error('  2. Copy contents')
    console.error('  3. Paste in Supabase SQL Editor')
    console.error('  4. Click Run')
    throw new Error('Missing DATABASE_URL')
  }

  const sqlPath = path.join(__dirname, '../database/migrate-all.sql')

  if (!fs.existsSync(sqlPath)) {
    console.error(`❌ Migration file not found: ${sqlPath}`)
    throw new Error(`Migration file not found: ${sqlPath}`)
  }

  const sql = fs.readFileSync(sqlPath, 'utf8')

  console.log('🚀 Starting database migration...')
  console.log('')

  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  })
  let lockAcquired = false

  try {
    console.log('📡 Connecting to database...')
    await client.connect()
    console.log('✅ Connected')
    console.log('')

    console.log('🔒 Acquiring migration lock...')
    await client.query("SELECT pg_advisory_lock(hashtext('stockwise_migrate_all'))")
    lockAcquired = true
    console.log('✅ Migration lock acquired')
    console.log('')

    console.log('📝 Running migration script...')
    console.log('   This may take a few seconds...')
    console.log('')

    // PostgreSQL can handle multiple statements separated by semicolons.
    await client.query(sql)
    console.log('✅ Migration script executed successfully')
    console.log('')

    // Run verification queries
    console.log('🔍 Verifying migration...')
    console.log('')

    // Check tables
    const tablesResult = await client.query(`
      SELECT COUNT(*) as count
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_name IN ('suppliers', 'products', 'customers', 'orders', 'order_items', 'users')
    `)
    const tableCount = parseInt(tablesResult.rows[0].count)
    console.log(`   Tables: ${tableCount}/6 ${tableCount === 6 ? '✅' : '❌'}`)

    // Check indexes
    const indexesResult = await client.query(`
      SELECT COUNT(*) as count
      FROM pg_indexes 
      WHERE schemaname = 'public' 
        AND indexname LIKE 'idx_%'
        AND tablename IN ('suppliers', 'products', 'customers', 'orders', 'order_items', 'users')
    `)
    const indexCount = parseInt(indexesResult.rows[0].count)
    console.log(`   Indexes: ${indexCount} created ✅`)

    // Check triggers
    const triggersResult = await client.query(`
      SELECT COUNT(*) as count
      FROM pg_trigger t
      JOIN pg_class c ON t.tgrelid = c.oid
      WHERE c.relname IN ('suppliers', 'products', 'customers', 'orders', 'users')
        AND t.tgname LIKE 'update_%_updated_at'
    `)
    const triggerCount = parseInt(triggersResult.rows[0].count)
    console.log(`   Triggers: ${triggerCount}/5 ${triggerCount === 5 ? '✅' : '❌'}`)

    // Check RLS
    const rlsResult = await client.query(`
      SELECT COUNT(*) as count
      FROM pg_tables 
      WHERE schemaname = 'public' 
        AND tablename IN ('suppliers', 'products', 'customers', 'orders', 'order_items', 'users')
        AND rowsecurity = true
    `)
    const rlsCount = parseInt(rlsResult.rows[0].count)
    console.log(`   RLS Enabled: ${rlsCount}/6 ${rlsCount === 6 ? '✅' : '❌'}`)

    // Check policies
    const policiesResult = await client.query(`
      SELECT COUNT(*) as count
      FROM pg_policies 
      WHERE schemaname = 'public' 
        AND tablename IN ('suppliers', 'products', 'customers', 'orders', 'order_items', 'users')
    `)
    const policyCount = parseInt(policiesResult.rows[0].count)
    console.log(`   Policies: ${policyCount}/6 ${policyCount === 6 ? '✅' : '❌'}`)

    console.log('')
    
    if (tableCount === 6 && triggerCount === 5 && rlsCount === 6 && policyCount === 6) {
      console.log('🎉 Migration successful! All database objects created.')
      console.log('')
      console.log('Next steps:')
      console.log('  1. Verify tables in Supabase Dashboard → Table Editor')
      console.log('  2. Test API: curl http://localhost:3005/api/suppliers')
      console.log('  3. Start backend: npm run dev')
    } else {
      console.log('⚠️  Migration completed but some checks failed.')
      console.log('   Check the output above for details.')
      console.log('   You may need to run the SQL script manually in Supabase SQL Editor.')
      throw new Error('Migration verification failed')
    }

  } catch (err) {
    console.error('')
    console.error('❌ Migration failed:', err.message)
    console.error('')
    console.error('Error details:', err)
    console.error('')
    console.error('Alternative: Run the SQL script manually:')
    console.error('  1. Open backend/database/migrate-all.sql')
    console.error('  2. Copy all contents')
    console.error('  3. Go to Supabase Dashboard → SQL Editor')
    console.error('  4. Paste and click Run')
    throw err
  } finally {
    if (lockAcquired) {
      try {
        await client.query("SELECT pg_advisory_unlock(hashtext('stockwise_migrate_all'))")
      } catch (err) {
        console.warn('⚠️  Could not release migration lock explicitly:', err.message)
      }
    }
    await client.end()
  }
}

if (require.main === module) {
  run().catch(() => {
    process.exit(1)
  })
}

module.exports = run
