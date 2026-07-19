/**
 * Flexible in-memory rate limiter for API routes
 * Configurable via env: RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS
 */

const store = new Map()

// Very flexible defaults: 2000 req per 15 min per IP
const MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX || '2000', 10)
const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10) // 15 min

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for']
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  return req.socket?.remoteAddress || req.connection?.remoteAddress || 'unknown'
}

function cleanup() {
  const now = Date.now()
  for (const [key, data] of store.entries()) {
    if (now - data.windowStart > WINDOW_MS) {
      store.delete(key)
    }
  }
}

/**
 * Check rate limit. Returns true if rate limited (response already sent), false to continue.
 */
function rateLimit(req, res) {
  const ip = getClientIp(req)
  const now = Date.now()

  if (!store.has(ip)) {
    store.set(ip, { count: 1, windowStart: now })
    console.log('[RATE_LIMIT] New IP', { ip, count: 1 })
    return false
  }

  const data = store.get(ip)
  if (now - data.windowStart > WINDOW_MS) {
    data.count = 1
    data.windowStart = now
    console.log('[RATE_LIMIT] Window reset', { ip, count: 1 })
    return false
  }

  data.count++
  console.log('[RATE_LIMIT] Request count', { ip, count: data.count, limit: MAX_REQUESTS })
  
  if (data.count > MAX_REQUESTS) {
    console.warn('[RATE_LIMIT] Rate limit exceeded', {
      ip,
      count: data.count,
      limit: MAX_REQUESTS,
      windowMs: WINDOW_MS
    })
    res.setHeader('X-RateLimit-Limit', MAX_REQUESTS)
    res.setHeader('X-RateLimit-Remaining', 0)
    res.setHeader('Retry-After', Math.ceil(WINDOW_MS / 1000))
    res.status(429).json({
      success: false,
      error: 'Too many requests. Please try again later.',
    })
    return true
  }

  // Periodic cleanup
  if (Math.random() < 0.01) cleanup()

  return false
}

module.exports = { rateLimit, getClientIp }
