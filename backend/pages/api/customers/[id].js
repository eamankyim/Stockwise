const { getCustomerById, updateCustomer, deleteCustomer } = require('../../../lib/db')
const { cors, handleError, sendSuccess, rateLimit, requestLogger } = require('../../../lib/middleware')

module.exports = async function handler(req, res) {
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
  const { businessName, contactPerson, phone, email, address, creditLimit, status } = req.body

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
  if (creditLimit !== undefined) updates.creditLimit = Number(creditLimit)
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
