const { rateLimit } = require('./rateLimit')
const { logger, requestLogger } = require('./logger')

// CORS - from env only (ALLOWED_ORIGINS comma-separated)
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean)

function cors(req, res) {
  const origin = (req.headers.origin || '').replace(/\/$/, '')
  const isAllowed =
    ALLOWED_ORIGINS.length > 0 && origin && ALLOWED_ORIGINS.includes(origin)
  const allowOrigin = isAllowed ? origin : null

  if (allowOrigin) {
    res.setHeader('Access-Control-Allow-Credentials', 'true')
    res.setHeader('Access-Control-Allow-Origin', allowOrigin)
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT')
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  )

  if (req.method === 'OPTIONS') {
    res.status(200).end()
    return true
  }
  return false
}

// Error handler
function handleError(res, error, statusCode = 500) {
  logger.error('API Error', { error: error.message, stack: error.stack })
  res.status(statusCode).json({
    success: false,
    error: error.message || 'Internal server error',
  })
}

// Success response helper
function sendSuccess(res, data, statusCode = 200) {
  res.status(statusCode).json({
    success: true,
    data,
  })
}

module.exports = {
  cors,
  handleError,
  sendSuccess,
  rateLimit,
  logger,
  requestLogger,
}
