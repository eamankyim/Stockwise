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

  logger.debug('CORS check', {
    origin,
    allowedOrigins: ALLOWED_ORIGINS,
    isAllowed: !!allowOrigin,
    method: req.method
  })

  if (allowOrigin) {
    res.setHeader('Access-Control-Allow-Credentials', 'true')
    res.setHeader('Access-Control-Allow-Origin', allowOrigin)
    logger.debug('CORS headers set', { allowOrigin })
  } else if (ALLOWED_ORIGINS.length === 0 && origin) {
    // When not configured, reflect request origin so frontend can connect
    res.setHeader('Access-Control-Allow-Origin', origin)
    logger.debug('CORS: Reflecting origin (no ALLOWED_ORIGINS)', { origin })
  } else if (origin) {
    logger.warn('CORS: Origin not allowed', { origin, allowedOrigins: ALLOWED_ORIGINS })
  }
  
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT')
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  )

  if (req.method === 'OPTIONS') {
    logger.debug('CORS preflight request handled')
    res.status(200).end()
    return true
  }
  return false
}

function getPublicErrorMessage(error) {
  const msg = error?.message || ''
  const details = typeof error?.details === 'string' ? error.details : ''
  const combined = `${msg} ${details}`

  if (error?.code === 'MISSING_ENV_VARS') {
    return 'Database not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env.local.'
  }
  if (
    msg === 'TypeError: fetch failed' ||
    combined.includes('ENOTFOUND') ||
    combined.includes('ECONNREFUSED') ||
    combined.includes('ETIMEDOUT')
  ) {
    return 'Cannot reach the database. Verify SUPABASE_URL, your network connection, and that your Supabase project is active.'
  }
  if (error?.code === 'TABLE_NOT_FOUND') {
    return error.message
  }

  return msg || 'Internal server error'
}

// Error handler
function handleError(res, error, statusCode = 500) {
  const errorDetails = {
    message: error.message,
    code: error.code,
    statusCode,
    stack: error.stack,
    name: error.name,
    details: error.details,
  }
  
  logger.error('API Error', errorDetails)
  
  // Check if response has already been sent
  if (res.headersSent) {
    logger.warn('Response already sent, cannot send error response', { 
      error: error.message,
      statusCode 
    })
    return
  }
  
  try {
    const publicMessage = getPublicErrorMessage(error)
    res.status(statusCode).json({
      success: false,
      error: publicMessage,
    })
    logger.debug('Error response sent', { statusCode, error: publicMessage })
  } catch (err) {
    logger.error('Failed to send error response', { 
      error: err.message,
      originalError: error.message 
    })
  }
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
