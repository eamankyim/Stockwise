const { getOrders, createOrder, getProducts, getCustomers, getProductById, updateProduct } = require('../../../lib/db')
const { cors, handleError, sendSuccess, rateLimit, requestLogger } = require('../../../lib/middleware')
const {
  VALID_FULFILLMENT_TYPES,
  VALID_ORDER_CHANNELS,
  VALID_PAYMENT_METHODS,
  VALID_PAYMENT_STATUSES,
  normalizeUnit,
  normalizeSinglesPerPack,
  getQuantityEntered,
  getStockStatus,
  getUsedCredit,
  assertCreditAllowed,
} = require('../../../lib/orderHelpers')

const handler = async function (req, res) {
  console.log('[orders] Request received', { method: req.method, url: req.url })
  requestLogger(req, res)
  if (cors(req, res)) return
  if (rateLimit(req, res)) return

  const method = (req.method || '').toUpperCase()
  console.log('[orders] Routing', { method })
  try {
    switch (method) {
      case 'GET':
        await handleGet(req, res)
        break
      case 'POST':
        await handlePost(req, res)
        break
      default:
        console.warn('[orders] Method not allowed', { method: method || req.method })
        if (!res.headersSent) {
          res.setHeader('Allow', 'GET, POST')
          res.status(405).json({ success: false, error: `Method ${method || req.method} not allowed` })
        }
    }
  } catch (error) {
    handleError(res, error)
  }
}

module.exports = handler
module.exports.default = handler

async function handleGet(req, res) {
  console.log('[orders] handleGet started')
  try {
    const orders = await getOrders()
    console.log('[orders] handleGet success', { count: orders?.length ?? 0 })
    if (!res.headersSent) sendSuccess(res, orders)
  } catch (error) {
    console.error('[orders] handleGet error:', error?.message, error?.code, error?.stack)
    if (!res.headersSent) {
      handleError(res, error)
    }
  }
}

async function handlePost(req, res) {
  console.log('[orders] handlePost started', { hasBody: !!req.body })
  try {
    const {
      customerId,
      items,
      status,
      fulfillmentType,
      orderChannel,
      deliveryAddress,
      deliveryNotes,
      paymentMethod,
      paymentStatus,
    } = req.body || {}

    if (!customerId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: customerId and items array',
      })
    }

    const normalizedFulfillmentType = fulfillmentType || 'pickup'
    const normalizedOrderChannel = orderChannel || 'in_person'
    const normalizedPaymentMethod = paymentMethod || 'cash'
    const normalizedPaymentStatus = paymentStatus || 'unpaid'
    const trimmedAddress = typeof deliveryAddress === 'string' ? deliveryAddress.trim() : ''
    const trimmedNotes = typeof deliveryNotes === 'string' ? deliveryNotes.trim() : ''

    if (!VALID_FULFILLMENT_TYPES.includes(normalizedFulfillmentType)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid fulfillmentType. Must be: pickup or delivery',
      })
    }

    if (!VALID_ORDER_CHANNELS.includes(normalizedOrderChannel)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid orderChannel. Must be: in_person or online_call',
      })
    }

    if (!VALID_PAYMENT_METHODS.includes(normalizedPaymentMethod)) {
      return res.status(400).json({
        success: false,
        error: `Invalid paymentMethod. Must be one of: ${VALID_PAYMENT_METHODS.join(', ')}`,
      })
    }

    if (!VALID_PAYMENT_STATUSES.includes(normalizedPaymentStatus)) {
      return res.status(400).json({
        success: false,
        error: `Invalid paymentStatus. Must be one of: ${VALID_PAYMENT_STATUSES.join(', ')}`,
      })
    }

    if (normalizedFulfillmentType === 'delivery' && !trimmedAddress) {
      return res.status(400).json({
        success: false,
        error: 'Delivery address is required when fulfillmentType is delivery',
      })
    }

    const customers = await getCustomers()
    const products = await getProducts()
    const existingOrders = await getOrders()

    const customer = customers.find(c => String(c.id) === String(customerId))
    if (!customer) {
      return res.status(404).json({
        success: false,
        error: 'Customer not found',
      })
    }

    const processedItems = []
    for (const item of items) {
      const product = products.find(p => String(p.id) === String(item.productId))
      if (!product) {
        return res.status(404).json({
          success: false,
          error: `Product with id ${item.productId} not found`,
        })
      }

      const quantityUnit = normalizeUnit(item.quantityUnit || product.defaultQuantityUnit)
      const quantityEntered = Number(getQuantityEntered(item))
      const singlesPerPack = normalizeSinglesPerPack(item.singlesPerPack, product.singlesPerPack || 1)
      const quantitySingles = quantityUnit === 'pack' ? quantityEntered * singlesPerPack : quantityEntered

      if (!Number.isInteger(quantityEntered) || quantityEntered <= 0) {
        return res.status(400).json({
          success: false,
          error: `Quantity for ${product.name} must be a positive whole number`,
        })
      }

      if (!Number.isInteger(quantitySingles) || quantitySingles <= 0) {
        return res.status(400).json({
          success: false,
          error: `Quantity for ${product.name} must resolve to a positive whole number of singles`,
        })
      }

      if (quantityUnit === 'pack' && singlesPerPack <= 1) {
        return res.status(400).json({
          success: false,
          error: `Pack size for ${product.name} must be greater than 1`,
        })
      }

      if (product.stock < quantitySingles) {
        return res.status(400).json({
          success: false,
          error: `Insufficient stock for ${product.name}. Available: ${product.stock} singles, Requested: ${quantitySingles} singles`,
        })
      }

      processedItems.push({
        productId: product.id,
        productName: product.name,
        quantity: quantitySingles,
        quantityUnit,
        quantityEntered,
        singlesPerPack,
        quantitySingles,
        unitPrice: product.wholesalePrice,
        subtotal: product.wholesalePrice * quantitySingles,
      })
    }

    const totalAmount = processedItems.reduce((sum, item) => sum + item.subtotal, 0)

    const usedCredit = getUsedCredit(existingOrders, customer.id)
    const creditError = assertCreditAllowed(
      customer,
      totalAmount,
      normalizedPaymentMethod,
      normalizedPaymentStatus,
      usedCredit
    )
    if (creditError) {
      return res.status(400).json({ success: false, error: creditError })
    }

    const orderNumber = `ORD-${String(existingOrders.length + 1).padStart(3, '0')}`

    const newOrder = {
      orderNumber,
      customerId: customer.id,
      customerName: customer.businessName,
      date: new Date().toISOString().split('T')[0],
      status: status || 'pending',
      fulfillmentType: normalizedFulfillmentType,
      orderChannel: normalizedOrderChannel,
      deliveryAddress: normalizedFulfillmentType === 'delivery' ? trimmedAddress : null,
      deliveryNotes: normalizedFulfillmentType === 'delivery' && trimmedNotes ? trimmedNotes : null,
      paymentMethod: normalizedPaymentMethod,
      paymentStatus: normalizedPaymentStatus,
      items: processedItems,
      totalAmount,
    }

    const createdOrder = await createOrder(newOrder)

    for (const item of processedItems) {
      const product = await getProductById(item.productId)
      if (product) {
        const newStock = product.stock - item.quantitySingles
        await updateProduct(item.productId, {
          stock: newStock,
          status: getStockStatus(newStock),
        })
      }
    }

    console.log('[orders] handlePost success')
    if (!res.headersSent) sendSuccess(res, createdOrder, 201)
  } catch (error) {
    console.error('[orders] handlePost error:', error?.message, error?.code, error?.stack)
    if (!res.headersSent) handleError(res, error)
  }
}
