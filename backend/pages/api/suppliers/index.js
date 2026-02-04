const { getSuppliers, createSupplier } = require('../../../lib/db')
const { cors, handleError, sendSuccess, rateLimit, requestLogger } = require('../../../lib/middleware')

module.exports = async function handler(req, res) {
  requestLogger(req, res)
  if (cors(req, res)) return
  if (rateLimit(req, res)) return

  try {
    switch (req.method) {
      case 'GET':
        await handleGet(req, res)
        break
      case 'POST':
        await handlePost(req, res)
        break
      default:
        res.setHeader('Allow', ['GET', 'POST'])
        res.status(405).json({ success: false, error: `Method ${req.method} not allowed` })
    }
  } catch (error) {
    handleError(res, error)
  }
}

async function handleGet(req, res) {
  const suppliers = await getSuppliers()
  sendSuccess(res, suppliers)
}

async function handlePost(req, res) {
  const { name, contactPerson, phone, email, address } = req.body

  // Validation
  if (!name || !contactPerson || !phone || !email || !address) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields',
    })
  }

  const newSupplier = {
    name,
    contactPerson,
    phone,
    email,
    address,
  }

  const createdSupplier = await createSupplier(newSupplier)
  sendSuccess(res, createdSupplier, 201)
}
