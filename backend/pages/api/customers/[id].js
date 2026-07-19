const { getCustomerById, updateCustomer, deleteCustomer } = require('../../../lib/db')
const { cors, handleError, sendSuccess, rateLimit, requestLogger } = require('../../../lib/middleware')

const handler = async function (req, res) {
  requestLogger(req, res)
  if (cors(req, res)) return
  if (rateLimit(req, res)) return

  try {
    const { id } = req.query
    const customerId = parseInt(id)

    switch (req.method) {
      case 'GET':
        await handleGet(req, res, customerId)
        break
      case 'PUT':
        await handlePut(req, res, customerId)
        break
      case 'DELETE':
        await handleDelete(req, res, customerId)
        break
      default:
        res.setHeader('Allow', ['GET', 'PUT', 'DELETE'])
        res.status(405).json({ success: false, error: `Method ${req.method} not allowed` })
    }
  } catch (error) {
    handleError(res, error)
  }
}

module.exports = handler
module.exports.default = handler

async function handleGet(req, res, customerId) {
  const customer = await getCustomerById(customerId)

  if (!customer) {
    return res.status(404).json({
      success: false,
      error: 'Customer not found',
    })
  }

  sendSuccess(res, customer)
}

async function handlePut(req, res, customerId) {
  const {
    businessName,
    contactPerson,
    phone,
    email,
    address,
    creditLimit,
    customerType,
    region,
    location,
    market,
    minCreditAmount,
    maxCreditAmount,
    status,
  } = req.body

  const customer = await getCustomerById(customerId)
  if (!customer) {
    return res.status(404).json({
      success: false,
      error: 'Customer not found',
    })
  }

  const updates = {}
  if (businessName) updates.businessName = businessName
  if (contactPerson) updates.contactPerson = contactPerson
  if (phone) updates.phone = phone
  if (email) updates.email = email
  if (address) updates.address = address
  if (customerType) {
    if (!['local', 'international'].includes(customerType)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid customerType. Must be: local or international',
      })
    }
    updates.customerType = customerType
  }
  if (region !== undefined) updates.region = region
  if (location !== undefined) updates.location = location
  if (market !== undefined) updates.market = market
  if (minCreditAmount !== undefined || maxCreditAmount !== undefined || creditLimit !== undefined) {
    const nextMin = minCreditAmount !== undefined ? Number(minCreditAmount) : Number(customer.minCreditAmount || 0)
    const nextMax = maxCreditAmount !== undefined ? Number(maxCreditAmount) : Number(creditLimit ?? customer.maxCreditAmount ?? customer.creditLimit ?? 0)
    if (nextMin < 0 || nextMax < nextMin) {
      return res.status(400).json({
        success: false,
        error: 'Credit range must be non-negative and maxCreditAmount must be greater than or equal to minCreditAmount',
      })
    }
    updates.minCreditAmount = nextMin
    updates.maxCreditAmount = nextMax
    updates.creditLimit = nextMax
  }
  if (status) updates.status = status

  const updatedCustomer = await updateCustomer(customerId, updates)
  sendSuccess(res, updatedCustomer)
}

async function handleDelete(req, res, customerId) {
  const customer = await getCustomerById(customerId)
  if (!customer) {
    return res.status(404).json({
      success: false,
      error: 'Customer not found',
    })
  }

  await deleteCustomer(customerId)
  sendSuccess(res, { message: 'Customer deleted successfully' })
}
