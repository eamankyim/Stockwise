#!/usr/bin/env node
/**
 * Run users table migration against Supabase.
 * Requires DATABASE_URL (from Supabase: Settings > Database > Connection string > URI)
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env.local') })
require('dotenv').config({ path: require('path').join(__dirname, '../.env') })

const { Client } = require('pg')
const fs = require('fs')
const path = require('path')

async function run() {
  const dbUrl = process.env.DATABASE_URL
  if (!dbUrl) {
    console.error('Missing DATABASE_URL. Get it from Supabase Dashboard:')
    console.error('  Settings > Database > Connection string > URI')
    console.error('  Add to backend/.env.local: DATABASE_URL=postgresql://...')
    process.exit(1)
  }

  const sqlPath = path.join(__dirname, '../database/add-users-table.sql')
  const sql = fs.readFileSync(sqlPath, 'utf8')

  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  })
  try {
    await client.connect()
    await client.query(sql)
    console.log('✓ Users table created successfully')
  } catch (err) {
    console.error('Migration failed:', err.message)
    process.exit(1)
  } finally {
    await client.end()
  }
}

run()
