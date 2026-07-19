const { cors, requestLogger } = require('../../../lib/middleware')

/**
 * Public registration is disabled. StockWISE is staff-only.
 * Staff accounts must be provisioned outside the app (e.g. seed script / DB).
 */
async function handler(req, res) {
  requestLogger(req, res)
  if (cors(req, res)) return

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST'])
    return res.status(405).json({ success: false, error: `Method ${req.method} not allowed` })
  }

  return res.status(403).json({
    success: false,
    error: 'Public registration is disabled. Staff accounts only.',
  })
}

module.exports = handler
module.exports.default = handler
