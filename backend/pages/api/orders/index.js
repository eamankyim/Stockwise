const { getOrders, createOrder, getProducts, getCustomers, getProductById, updateProduct } = require('../../../lib/db')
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
  const orders = await getOrders()
  sendSuccess(res, orders)
}

async function handlePost(req, res) {
  const { customerId, items, status } = req.body

  // Validation
  if (!customerId || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields: customerId and items array',
    })
  }

  const customers = await getCustomers()
  const products = await getProducts()

  // Validate customer exists
  const customer = customers.find(c => c.id === Number(customerId))
  if (!customer) {
    return res.status(404).json({
      success: false,
      error: 'Customer not found',
    })
  }

  // Validate and process items
  const processedItems = []
  for (const item of items) {
    const product = products.find(p => p.id === Number(item.productId))
    if (!product) {
      return res.status(404).json({
        success: false,
        error: `Product with id ${item.productId} not found`,
      })
    }

    // Check stock availability
    if (product.stock < item.quantity) {
      return res.status(400).json({
        success: false,
        error: `Insufficient stock for ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}`,
      })
    }

    processedItems.push({
      productId: product.id,
      productName: product.name,
      quantity: Number(item.quantity),
      unitPrice: product.wholesalePrice,
      subtotal: product.wholesalePrice * Number(item.quantity),
    })
  }

  // Calculate total
  const totalAmount = processedItems.reduce((sum, item) => sum + item.subtotal, 0)

  // Get next order number
  const existingOrders = await getOrders()
  const orderNumber = `ORD-${String(existingOrders.length + 1).padStart(3, '0')}`

  const newOrder = {
    orderNumber,
    customerId: Number(customerId),
    customerName: customer.businessName,
    date: new Date().toISOString().split('T')[0],
    status: status || 'pending',
    items: processedItems,
    totalAmount,
  }

  // Create order
  const createdOrder = await createOrder(newOrder)

  // Update product stock
  for (const item of processedItems) {
    const product = await getProductById(item.productId)
    if (product) {
      const newStock = product.stock - item.quantity
      let newStatus = 'in-stock'
      if (newStock === 0) {
        newStatus = 'out-of-stock'
      } else if (newStock < 20) {
        newStatus = 'low-stock'
      }

      await updateProduct(item.productId, {
        stock: newStock,
        status: newStatus,
      })
    }
  }

  sendSuccess(res, createdOrder, 201)
}
