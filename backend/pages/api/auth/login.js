const bcrypt = require('bcryptjs')
const { getUserByEmail } = require('../../../lib/db')
const { cors, handleError, requestLogger } = require('../../../lib/middleware')

async function handler(req, res) {
  requestLogger(req, res)
  if (cors(req, res)) return

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST'])
    return res.status(405).json({ success: false, error: `Method ${req.method} not allowed` })
  }

  try {
    const { email, password } = req.body || {}

    if (!email?.trim() || !password?.trim()) {
      return res.status(400).json({ success: false, error: 'Email and password are required' })
    }

    const user = await getUserByEmail(email)
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' })
    }

    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' })
    }

    const userResponse = {
      id: user.id,
      email: user.email,
      displayName: user.displayName || user.email?.split('@')[0] || 'User',
    }

    res.status(200).json({
      success: true,
      user: userResponse,
    })
  } catch (err) {
    handleError(res, err)
  }
}

module.exports = handler
module.exports.default = handler
