const { getProducts, createProduct, getSuppliers } = require('../../../lib/db')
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
  const products = await getProducts()
  sendSuccess(res, products)
}

async function handlePost(req, res) {
  const { name, category, stock, wholesalePrice, retailPrice, minOrderQty, supplierId } = req.body

  // Validation
  if (!name || !category || stock === undefined || !wholesalePrice || !retailPrice || !minOrderQty || !supplierId) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields',
    })
  }

  // Get supplier name
  const suppliers = await getSuppliers()
  const supplier = suppliers.find(s => s.id === Number(supplierId))
  
  // Determine status
  let status = 'in-stock'
  if (Number(stock) === 0) {
    status = 'out-of-stock'
  } else if (Number(stock) < 20) {
    status = 'low-stock'
  }

  const newProduct = {
    name,
    category,
    stock: Number(stock),
    wholesalePrice: Number(wholesalePrice),
    retailPrice: Number(retailPrice),
    minOrderQty: Number(minOrderQty),
    supplierId: Number(supplierId),
    supplierName: supplier?.name || '',
    status,
  }

  const createdProduct = await createProduct(newProduct)
  sendSuccess(res, createdProduct, 201)
}
