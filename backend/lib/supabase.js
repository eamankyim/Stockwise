const { createClient } = require('@supabase/supabase-js')

// Supabase configuration - from env only (no hardcoded fallbacks)
const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Missing SUPABASE_URL or SUPABASE_ANON_KEY. Set them in backend/.env.local (see .env.example).'
  )
}

// Create Supabase client
const supabase = createClient(supabaseUrl, supabaseKey)

module.exports = supabase
