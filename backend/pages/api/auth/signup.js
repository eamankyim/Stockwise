const bcrypt = require('bcryptjs')
const { getUserByEmail, createUser } = require('../../../lib/db')
const { cors, handleError, requestLogger } = require('../../../lib/middleware')

async function handler(req, res) {
  requestLogger(req, res)
  if (cors(req, res)) return

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST'])
    return res.status(405).json({ success: false, error: `Method ${req.method} not allowed` })
  }

  try {
    const { email, password, displayName } = req.body || {}

    if (!email?.trim() || !password?.trim() || !displayName?.trim()) {
      return res.status(400).json({ success: false, error: 'Email, password, and display name are required' })
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters' })
    }

    const existing = await getUserByEmail(email)
    if (existing) {
      return res.status(400).json({
        success: false,
        error: 'An account with this email already exists. Try signing in.',
      })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const user = await createUser(email.trim(), passwordHash, displayName.trim())

    const userResponse = {
      id: user.id,
      email: user.email,
      displayName: user.displayName || user.email?.split('@')[0] || 'User',
    }

    res.status(201).json({
      success: true,
      user: userResponse,
      message: 'Account created successfully',
    })
  } catch (err) {
    handleError(res, err)
  }
}

module.exports = handler
module.exports.default = handler
