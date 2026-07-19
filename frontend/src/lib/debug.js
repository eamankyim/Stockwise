/**
 * Debug logging - set VITE_DEBUG=1 in .env to enable
 */
const enabled = import.meta.env.DEV || import.meta.env.VITE_DEBUG === '1'

export const log = (...args) => {
  if (enabled) console.log('[StockWISE]', ...args)
}

export const logApi = (label, url, options = {}) => {
  if (enabled) {
    console.log('[StockWISE API]', label, { url, method: options.method || 'GET' })
  }
}

export const logApiResponse = (label, res, data) => {
  if (enabled) {
    console.log('[StockWISE API]', label, 'response', {
      status: res?.status,
      ok: res?.ok,
      dataType: typeof data,
      dataLength: Array.isArray(data) ? data.length : undefined,
    })
  }
}

export const logError = (label, err) => {
  console.warn('[StockWISE]', label, err)
}
