const { getProductById, updateProduct, deleteProduct, getSuppliers } = require('../../../lib/db')
const { cors, handleError, sendSuccess, rateLimit, requestLogger } = require('../../../lib/middleware')

module.exports = async function handler(req, res) {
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
  const { name, category, stock, wholesalePrice, retailPrice, minOrderQty, supplierId } = req.body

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
  if (stock !== undefined) updates.stock = Number(stock)
  if (wholesalePrice !== undefined) updates.wholesalePrice = Number(wholesalePrice)
  if (retailPrice !== undefined) updates.retailPrice = Number(retailPrice)
  if (minOrderQty !== undefined) updates.minOrderQty = Number(minOrderQty)
  if (supplierId) updates.supplierId = Number(supplierId)

  // Get supplier name if supplierId is provided
  if (supplierId) {
    const suppliers = await getSuppliers()
    const supplier = suppliers.find(s => s.id === Number(supplierId))
    updates.supplierName = supplier?.name || ''
  }

  // Determine status if stock is updated
  if (stock !== undefined) {
    const stockValue = Number(stock)
    if (stockValue === 0) {
      updates.status = 'out-of-stock'
    } else if (stockValue < 20) {
      updates.status = 'low-stock'
    } else {
      updates.status = 'in-stock'
    }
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
