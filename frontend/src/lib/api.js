/**
 * API configuration - backend base URL (from env only)
 */
export const API_BASE = import.meta.env.VITE_API_URL

// Debug: log API base on load
if (import.meta.env.DEV || import.meta.env.VITE_DEBUG === '1') {
  console.log('[StockWISE] API_BASE:', API_BASE || '(not set - check VITE_API_URL)')
}
