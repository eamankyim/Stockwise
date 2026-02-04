const { cors, sendSuccess, rateLimit, requestLogger } = require('../../lib/middleware')

async function handler(req, res) {
  requestLogger(req, res)
  if (cors(req, res)) return
  if (rateLimit(req, res)) return

  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET'])
    return res.status(405).json({ success: false, error: `Method ${req.method} not allowed` })
  }

  sendSuccess(res, {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  })
}

module.exports = handler
module.exports.default = handler
