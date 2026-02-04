const { getCustomers, createCustomer } = require('../../../lib/db')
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
  const customers = await getCustomers()
  sendSuccess(res, customers)
}

async function handlePost(req, res) {
  const { businessName, contactPerson, phone, email, address, creditLimit, status } = req.body

  // Validation
  if (!businessName || !contactPerson || !phone || !email || !address || creditLimit === undefined) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields',
    })
  }

  const newCustomer = {
    businessName,
    contactPerson,
    phone,
    email,
    address,
    creditLimit: Number(creditLimit),
    status: status || 'active',
  }

  const createdCustomer = await createCustomer(newCustomer)
  sendSuccess(res, createdCustomer, 201)
}
