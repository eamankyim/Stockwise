const { getSupplierById, updateSupplier, deleteSupplier } = require('../../../lib/db')
const { cors, handleError, sendSuccess, rateLimit, requestLogger } = require('../../../lib/middleware')

const SUPPLIER_CATEGORIES = ['wholesaler', 'distributor', 'manufacturer', 'broker', 'other']

const handler = async function (req, res) {
  requestLogger(req, res)
  if (cors(req, res)) return
  if (rateLimit(req, res)) return

  try {
    const { id } = req.query
    const supplierId = parseInt(id)

    switch (req.method) {
      case 'GET':
        await handleGet(req, res, supplierId)
        break
      case 'PUT':
        await handlePut(req, res, supplierId)
        break
      case 'DELETE':
        await handleDelete(req, res, supplierId)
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

async function handleGet(req, res, supplierId) {
  const supplier = await getSupplierById(supplierId)

  if (!supplier) {
    return res.status(404).json({
      success: false,
      error: 'Supplier not found',
    })
  }

  sendSuccess(res, supplier)
}

async function handlePut(req, res, supplierId) {
  const { name, contactPerson, phone, email, address, supplierCategory, region, location, market, religion } = req.body

  const supplier = await getSupplierById(supplierId)
  if (!supplier) {
    return res.status(404).json({
      success: false,
      error: 'Supplier not found',
    })
  }

  const updates = {}
  if (name) updates.name = name
  if (supplierCategory) {
    if (!SUPPLIER_CATEGORIES.includes(supplierCategory)) {
      return res.status(400).json({
        success: false,
        error: `Invalid supplierCategory. Must be one of: ${SUPPLIER_CATEGORIES.join(', ')}`,
      })
    }
    updates.supplierCategory = supplierCategory
  }
  if (contactPerson) updates.contactPerson = contactPerson
  if (phone) updates.phone = phone
  if (email) updates.email = email
  if (address) updates.address = address
  if (region !== undefined) updates.region = region
  if (location !== undefined) updates.location = location
  if (market !== undefined) updates.market = market
  if (religion !== undefined) updates.religion = religion

  const updatedSupplier = await updateSupplier(supplierId, updates)
  sendSuccess(res, updatedSupplier)
}

async function handleDelete(req, res, supplierId) {
  const supplier = await getSupplierById(supplierId)
  if (!supplier) {
    return res.status(404).json({
      success: false,
      error: 'Supplier not found',
    })
  }

  await deleteSupplier(supplierId)
  sendSuccess(res, { message: 'Supplier deleted successfully' })
}
