const { getProducts, createProduct, getSuppliers } = require('../../../lib/db')
const { cors, handleError, sendSuccess, rateLimit, requestLogger, logger } = require('../../../lib/middleware')

const VALID_QUANTITY_UNITS = ['single', 'pack']

function normalizeUnit(unit) {
  return VALID_QUANTITY_UNITS.includes(unit) ? unit : 'single'
}

function normalizeSinglesPerPack(value) {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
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

async function handler(req, res) {
  try {
    logger.debug('Products API handler started', {
      method: req.method,
      url: req.url
    })

    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json')
    }

    requestLogger(req, res)
    if (cors(req, res)) return
    if (rateLimit(req, res)) return

    logger.debug('Routing request', { method: req.method })
    switch (req.method) {
      case 'GET':
        await handleGet(req, res)
        break
      case 'POST':
        await handlePost(req, res)
        break
      default:
        logger.warn('Method not allowed', { method: req.method })
        if (!res.headersSent) {
          res.setHeader('Allow', ['GET', 'POST'])
          res.status(405).json({ success: false, error: `Method ${req.method} not allowed` })
        }
    }
  } catch (error) {
    logger.error('Unhandled error in products handler', {
      error: error.message,
      method: req.method
    })
    handleError(res, error)
  }
}

module.exports = handler
module.exports.default = handler

async function handleGet(req, res) {
  if (res.headersSent) return
  try {
    logger.debug('Fetching products')
    const products = await getProducts()
    logger.debug('Products fetched', { count: products?.length || 0 })
    sendSuccess(res, products)
  } catch (error) {
    logger.error('Error in handleGet', { error: error.message })
    handleError(res, error)
  }
}

async function handlePost(req, res) {
  if (res.headersSent) return
  
  try {
    logger.debug('Processing product creation', { body: req.body })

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

    // Validation
    const missingFields = []
    if (!name) missingFields.push('name')
    if (!category) missingFields.push('category')
    if (stock === undefined) missingFields.push('stock')
    if (!wholesalePrice) missingFields.push('wholesalePrice')
    if (!retailPrice) missingFields.push('retailPrice')
    if (!minOrderQty) missingFields.push('minOrderQty')
    if (!supplierId) missingFields.push('supplierId')

    if (missingFields.length > 0) {
      logger.warn('Validation failed', { missingFields })
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        missingFields
      })
    }

    const quantityUnit = normalizeUnit(defaultQuantityUnit)
    const packSize = normalizeSinglesPerPack(singlesPerPack)
    const stockSingles = toSingles(stock, quantityUnit, packSize)

    if (stockSingles === null || !Number.isInteger(stockSingles)) {
      return res.status(400).json({
        success: false,
        error: 'Stock must resolve to a whole number of singles',
      })
    }

    if (quantityUnit === 'pack' && packSize <= 1) {
      return res.status(400).json({
        success: false,
        error: 'singlesPerPack must be greater than 1 when defaultQuantityUnit is pack',
      })
    }

    // Get supplier name
    logger.debug('Fetching suppliers for product creation')
    const suppliers = await getSuppliers()
    const supplier = suppliers.find(s => s.id === Number(supplierId))
    
    if (!supplier) {
      logger.warn('Supplier not found', { supplierId })
    }
    
    const newProduct = {
      name,
      category,
      stock: stockSingles,
      defaultQuantityUnit: quantityUnit,
      singlesPerPack: packSize,
      wholesalePrice: Number(wholesalePrice),
      retailPrice: Number(retailPrice),
      minOrderQty: Number(minOrderQty),
      supplierId: Number(supplierId),
      supplierName: supplier?.name || '',
      status: getStockStatus(stockSingles),
    }

    logger.debug('Creating product', { name, category, supplierId })
    const createdProduct = await createProduct(newProduct)
    logger.debug('Product created', { id: createdProduct?.id, name: createdProduct?.name })
    sendSuccess(res, createdProduct, 201)
  } catch (error) {
    logger.error('Error in handlePost', {
      error: error.message,
      code: error.code,
      body: req.body
    })
    handleError(res, error)
  }
}
