/**
 * Simple structured logger for the API
 * Uses console directly for reliable output in Next.js
 */

const LOG_LEVEL = (process.env.LOG_LEVEL || 'info').toLowerCase()
const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 }

function timestamp() {
  return new Date().toISOString()
}

function format(level, message, meta = {}) {
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : ''
  return `[${timestamp()}] [${level.toUpperCase()}] ${message}${metaStr}`
}

function log(level, message, meta) {
  if (LEVELS[level] >= (LEVELS[LOG_LEVEL] ?? 1)) {
    const fn = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log
    fn(format(level, message, meta))
  }
}

const logger = {
  debug: (msg, meta) => log('debug', msg, meta),
  info: (msg, meta) => log('info', msg, meta),
  warn: (msg, meta) => log('warn', msg, meta),
  error: (msg, meta) => log('error', msg, meta),
}

/**
 * Log request + patch res to log when response is sent.
 * Next.js res.on('finish') often doesn't fire, so we wrap res.json/res.end instead.
 */
function requestLogger(req, res) {
  const start = Date.now()
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown'
  const { method, url } = req

  logger.info(`→ ${method} ${url}`, { ip })

  let logged = false
  const logResponse = () => {
    if (logged) return
    logged = true
    const duration = Date.now() - start
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'
    logger[level](`← ${method} ${url} ${res.statusCode} ${duration}ms`, { ip, status: res.statusCode, duration })
  }

  if (typeof res.json === 'function') {
    const origJson = res.json.bind(res)
    res.json = function (body) {
      logResponse()
      return origJson(body)
    }
  }

  const origEnd = res.end.bind(res)
  res.end = function (...args) {
    logResponse()
    return origEnd(...args)
  }
}

module.exports = { logger, requestLogger }
