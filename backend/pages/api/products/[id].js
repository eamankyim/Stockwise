const { getProductById, updateProduct, deleteProduct, getSuppliers } = require('../../../lib/db')
const { cors, handleError, sendSuccess, rateLimit, requestLogger } = require('../../../lib/middleware')

const VALID_QUANTITY_UNITS = ['single', 'pack']

function normalizeUnit(unit, fallback = 'single') {
  return VALID_QUANTITY_UNITS.includes(unit) ? unit : fallback
}

function normalizeSinglesPerPack(value, fallback = 1) {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

function toSingles(quantity, unit, singlesPerPack) {
  const parsed = Number(quantity)
  if (!Number.isFinite(parsed) || parsed < 0) return null
  return unit === 'pack' ? parsed * singlesPerPack : parsed
}

function getStockStatus(stockSingles) {
  if (stockSingles === 0) return 'out-of-stock'
  if (stockSingles < 20) return 'low-stock'
  return 'in-stock'
}

const handler = async function (req, res) {
  requestLogger(req, res)
  if (cors(req, res)) return
  if (rateLimit(req, res)) return

  try {
    const { id } = req.query
    const productId = parseInt(id)

    switch (req.method) {
      case 'GET':
        await handleGet(req, res, productId)
        break
      case 'PUT':
        await handlePut(req, res, productId)
        break
      case 'DELETE':
        await handleDelete(req, res, productId)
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

async function handleGet(req, res, productId) {
  const product = await getProductById(productId)

  if (!product) {
    return res.status(404).json({
      success: false,
      error: 'Product not found',
    })
  }

  sendSuccess(res, product)
}

async function handlePut(req, res, productId) {
  const {
    name,
    category,
    stock,
    wholesalePrice,
    retailPrice,
    minOrderQty,
    supplierId,
    defaultQuantityUnit,
    singlesPerPack,
  } = req.body

  const product = await getProductById(productId)
  if (!product) {
    return res.status(404).json({
      success: false,
      error: 'Product not found',
    })
  }

  const updates = {}
  if (name) updates.name = name
  if (category) updates.category = category
  if (wholesalePrice !== undefined) updates.wholesalePrice = Number(wholesalePrice)
  if (retailPrice !== undefined) updates.retailPrice = Number(retailPrice)
  if (minOrderQty !== undefined) updates.minOrderQty = Number(minOrderQty)
  if (supplierId) updates.supplierId = Number(supplierId)

  const quantityUnit = normalizeUnit(defaultQuantityUnit, product.defaultQuantityUnit || 'single')
  const packSize = normalizeSinglesPerPack(singlesPerPack, product.singlesPerPack || 1)
  updates.defaultQuantityUnit = quantityUnit
  updates.singlesPerPack = packSize

  if (quantityUnit === 'pack' && packSize <= 1) {
    return res.status(400).json({
      success: false,
      error: 'singlesPerPack must be greater than 1 when defaultQuantityUnit is pack',
    })
  }

  if (stock !== undefined) {
    const stockSingles = toSingles(stock, quantityUnit, packSize)
    if (stockSingles === null || !Number.isInteger(stockSingles)) {
      return res.status(400).json({
        success: false,
        error: 'Stock must resolve to a whole number of singles',
      })
    }
    updates.stock = stockSingles
    updates.status = getStockStatus(stockSingles)
  }

  // Get supplier name if supplierId is provided
  if (supplierId) {
    const suppliers = await getSuppliers()
    const supplier = suppliers.find(s => s.id === Number(supplierId))
    updates.supplierName = supplier?.name || ''
  }

  const updatedProduct = await updateProduct(productId, updates)
  sendSuccess(res, updatedProduct)
}

async function handleDelete(req, res, productId) {
  const product = await getProductById(productId)
  if (!product) {
    return res.status(404).json({
      success: false,
      error: 'Product not found',
    })
  }

  await deleteProduct(productId)
  sendSuccess(res, { message: 'Product deleted successfully' })
}
