const bcrypt = require('bcryptjs')
const { getUserByEmail, updateUserPassword } = require('../../../lib/db')
const { cors, handleError, requestLogger } = require('../../../lib/middleware')

async function handler(req, res) {
  requestLogger(req, res)
  if (cors(req, res)) return

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST'])
    return res.status(405).json({ success: false, error: `Method ${req.method} not allowed` })
  }

  try {
    const { email, currentPassword, newPassword } = req.body || {}

    if (!email?.trim() || !currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'Email, current password, and new password are required',
      })
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'New password must be at least 6 characters',
      })
    }

    const user = await getUserByEmail(email)
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid email or current password' })
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash)
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Invalid email or current password' })
    }

    const passwordHash = await bcrypt.hash(newPassword, 10)
    await updateUserPassword(email.trim(), passwordHash)

    res.status(200).json({
      success: true,
      message: 'Password updated successfully',
    })
  } catch (err) {
    handleError(res, err)
  }
}

module.exports = handler
module.exports.default = handler
