/**
 * Supabase Database Client
 * 
 * IMPORTANT: Supabase is used ONLY as a database (PostgreSQL).
 * All backend logic, authentication, validation, and business rules
 * are handled by the Next.js backend API routes.
 * 
 * This module provides a database connection wrapper - Supabase is NOT
 * used for:
 * - Authentication (handled by backend with bcrypt)
 * - Authorization (handled by backend)
 * - Business logic (handled by backend API routes)
 * - API endpoints (handled by Next.js API routes)
 * 
 * Supabase is ONLY used for:
 * - Database storage (PostgreSQL tables)
 * - Database queries (SELECT, INSERT, UPDATE, DELETE)
 */

const { createClient } = require('@supabase/supabase-js')

// Database connection configuration - from env only (no hardcoded fallbacks)
const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_ANON_KEY

// Lazy initialization to avoid crashing on module load
let supabaseClient = null

/**
 * Get Supabase database client
 * This is a database connection only - not a backend service
 * @returns {Object} Supabase client for database operations
 */
function getSupabaseClient() {
  // Log environment variable status (without exposing values)
  const hasUrl = !!supabaseUrl
  const hasKey = !!supabaseKey
  
  if (!hasUrl || !hasKey) {
    const error = new Error(
      'Missing SUPABASE_URL or SUPABASE_ANON_KEY. Please set these environment variables in Vercel.'
    )
    error.code = 'MISSING_ENV_VARS'
    console.error('[DATABASE] Missing database connection variables', {
      hasUrl,
      hasKey,
      urlLength: supabaseUrl?.length || 0,
      keyLength: supabaseKey?.length || 0
    })
    throw error
  }
  
  if (!supabaseClient) {
    try {
      console.log('[DATABASE] Initializing database connection', {
        urlSet: !!supabaseUrl,
        keySet: !!supabaseKey,
        urlPrefix: supabaseUrl?.substring(0, 20) + '...'
      })
      // Create Supabase client - this is just a database connection wrapper
      // We're using Supabase's PostgREST API to access PostgreSQL
      supabaseClient = createClient(supabaseUrl, supabaseKey)
      console.log('[DATABASE] Database connection initialized successfully')
    } catch (err) {
      const error = new Error(`Failed to initialize database connection: ${err.message}`)
      error.code = 'DATABASE_INIT_ERROR'
      error.originalError = err
      console.error('[DATABASE] Database connection initialization failed', {
        error: err.message,
        stack: err.stack
      })
      throw error
    }
  }
  
  return supabaseClient
}

// Export a getter function instead of direct client
// This allows error handling at runtime rather than module load time
module.exports = getSupabaseClient
