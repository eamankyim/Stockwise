const {
  getOrderById,
  updateOrder,
  deleteOrder,
  getProducts,
  getCustomers,
  getOrders,
  getProductById,
  updateProduct,
} = require('../../../lib/db')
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
  requestLogger(req, res)
  if (cors(req, res)) return
  if (rateLimit(req, res)) return

  try {
    const { id } = req.query
    const orderId = parseInt(id)

    switch (req.method) {
      case 'GET':
        await handleGet(req, res, orderId)
        break
      case 'PUT':
        await handlePut(req, res, orderId)
        break
      case 'DELETE':
        await handleDelete(req, res, orderId)
        break
      default:
        res.setHeader('Allow', ['GET', 'PUT', 'DELETE'])
        res.status(405).json({ success: false, error: `Method ${req.method} not allowed` })
    }
  } catch (error) {
    handleError(res, error)
  }
}

async function handleGet(req, res, orderId) {
  const order = await getOrderById(orderId)

  if (!order) {
    return res.status(404).json({
      success: false,
      error: 'Order not found',
    })
  }

  sendSuccess(res, order)
}

function processItemsPayload(items, products, stockBonusByProductId = {}) {
  const processedItems = []
  const requestedByProduct = {}

  for (const item of items) {
    const product = products.find(p => String(p.id) === String(item.productId))
    if (!product) {
      return { error: `Product with id ${item.productId} not found` }
    }

    const quantityUnit = normalizeUnit(item.quantityUnit || product.defaultQuantityUnit)
    const quantityEntered = Number(getQuantityEntered(item))
    const singlesPerPack = normalizeSinglesPerPack(item.singlesPerPack, product.singlesPerPack || 1)
    const quantitySingles = quantityUnit === 'pack' ? quantityEntered * singlesPerPack : quantityEntered

    if (!Number.isInteger(quantityEntered) || quantityEntered <= 0) {
      return { error: `Quantity for ${product.name} must be a positive whole number` }
    }

    if (!Number.isInteger(quantitySingles) || quantitySingles <= 0) {
      return { error: `Quantity for ${product.name} must resolve to a positive whole number of singles` }
    }

    if (quantityUnit === 'pack' && singlesPerPack <= 1) {
      return { error: `Pack size for ${product.name} must be greater than 1` }
    }

    const productKey = String(product.id)
    requestedByProduct[productKey] = (requestedByProduct[productKey] || 0) + quantitySingles
    const available = Number(product.stock || 0) + Number(stockBonusByProductId[productKey] || 0)
    if (requestedByProduct[productKey] > available) {
      return {
        error: `Insufficient stock for ${product.name}. Available: ${available} singles, Requested: ${requestedByProduct[productKey]} singles`,
      }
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

  return { processedItems }
}

async function applyStockDelta(stockDeltaByProductId) {
  for (const [productId, delta] of Object.entries(stockDeltaByProductId)) {
    if (!delta) continue
    const product = await getProductById(productId)
    if (!product) continue
    const newStock = Math.max(0, Number(product.stock || 0) + Number(delta))
    await updateProduct(productId, {
      stock: newStock,
      status: getStockStatus(newStock),
    })
  }
}

async function handlePut(req, res, orderId) {
  const {
    status,
    fulfillmentType,
    orderChannel,
    deliveryAddress,
    deliveryNotes,
    paymentMethod,
    paymentStatus,
    items,
    customerId,
  } = req.body || {}

  const order = await getOrderById(orderId)
  if (!order) {
    return res.status(404).json({
      success: false,
      error: 'Order not found',
    })
  }

  if (status && !['pending', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid status. Must be: pending, completed, or cancelled',
    })
  }

  if (fulfillmentType && !VALID_FULFILLMENT_TYPES.includes(fulfillmentType)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid fulfillmentType. Must be: pickup or delivery',
    })
  }

  if (orderChannel && !VALID_ORDER_CHANNELS.includes(orderChannel)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid orderChannel. Must be: in_person or online_call',
    })
  }

  if (paymentMethod && !VALID_PAYMENT_METHODS.includes(paymentMethod)) {
    return res.status(400).json({
      success: false,
      error: `Invalid paymentMethod. Must be one of: ${VALID_PAYMENT_METHODS.join(', ')}`,
    })
  }

  if (paymentStatus && !VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
    return res.status(400).json({
      success: false,
      error: `Invalid paymentStatus. Must be one of: ${VALID_PAYMENT_STATUSES.join(', ')}`,
    })
  }

  const editingItems = items !== undefined
  if (editingItems) {
    if (order.status !== 'pending') {
      return res.status(400).json({
        success: false,
        error: 'Only pending orders can have their line items edited',
      })
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'items must be a non-empty array when editing order lines',
      })
    }
  }

  const nextFulfillmentType = fulfillmentType || order.fulfillmentType || 'pickup'
  const hasAddressUpdate = deliveryAddress !== undefined
  const hasNotesUpdate = deliveryNotes !== undefined
  const trimmedAddress = hasAddressUpdate
    ? (typeof deliveryAddress === 'string' ? deliveryAddress.trim() : '')
    : (order.deliveryAddress || '')
  const trimmedNotes = hasNotesUpdate
    ? (typeof deliveryNotes === 'string' ? deliveryNotes.trim() : '')
    : (order.deliveryNotes || '')

  const touchingDeliveryFields = Boolean(fulfillmentType) || hasAddressUpdate || hasNotesUpdate
  if (touchingDeliveryFields && nextFulfillmentType === 'delivery' && !trimmedAddress) {
    return res.status(400).json({
      success: false,
      error: 'Delivery address is required when fulfillmentType is delivery',
    })
  }

  const updates = {}
  if (status) updates.status = status
  if (fulfillmentType) updates.fulfillmentType = fulfillmentType
  if (orderChannel) updates.orderChannel = orderChannel
  if (paymentMethod) updates.paymentMethod = paymentMethod
  if (paymentStatus) updates.paymentStatus = paymentStatus

  let nextCustomer = null
  if (customerId !== undefined) {
    if (order.status !== 'pending') {
      return res.status(400).json({
        success: false,
        error: 'Customer can only be changed on pending orders',
      })
    }
    const customers = await getCustomers()
    nextCustomer = customers.find(c => String(c.id) === String(customerId))
    if (!nextCustomer) {
      return res.status(404).json({ success: false, error: 'Customer not found' })
    }
    updates.customerId = nextCustomer.id
    updates.customerName = nextCustomer.businessName
  }

  if (touchingDeliveryFields) {
    if (nextFulfillmentType === 'pickup') {
      updates.deliveryAddress = null
      updates.deliveryNotes = null
    } else {
      updates.deliveryAddress = trimmedAddress
      updates.deliveryNotes = trimmedNotes || null
    }
  }

  let processedItems = null
  if (editingItems) {
    const products = await getProducts()
    const stockBonusByProductId = {}
    for (const oldItem of order.items || []) {
      const key = String(oldItem.productId)
      stockBonusByProductId[key] = (stockBonusByProductId[key] || 0) + Number(oldItem.quantitySingles || oldItem.quantity || 0)
    }

    const result = processItemsPayload(items, products, stockBonusByProductId)
    if (result.error) {
      return res.status(400).json({ success: false, error: result.error })
    }
    processedItems = result.processedItems
    updates.items = processedItems
    updates.totalAmount = processedItems.reduce((sum, item) => sum + item.subtotal, 0)
  }

  const nextPaymentMethod = paymentMethod || order.paymentMethod || 'cash'
  const nextPaymentStatus = paymentStatus || order.paymentStatus || 'unpaid'
  const nextTotal = updates.totalAmount !== undefined ? updates.totalAmount : Number(order.totalAmount || 0)
  const creditRelevant =
    editingItems ||
    paymentMethod !== undefined ||
    paymentStatus !== undefined ||
    customerId !== undefined

  if (creditRelevant) {
    const customers = await getCustomers()
    const customer =
      nextCustomer ||
      customers.find(c => String(c.id) === String(updates.customerId || order.customerId))
    if (customer) {
      const allOrders = await getOrders()
      const usedCredit = getUsedCredit(allOrders, customer.id, orderId)
      const creditError = assertCreditAllowed(
        customer,
        nextTotal,
        nextPaymentMethod,
        nextPaymentStatus,
        usedCredit
      )
      if (creditError) {
        return res.status(400).json({ success: false, error: creditError })
      }
    }
  }

  if (editingItems && processedItems) {
    const stockDelta = {}
    for (const oldItem of order.items || []) {
      const key = String(oldItem.productId)
      stockDelta[key] = (stockDelta[key] || 0) + Number(oldItem.quantitySingles || oldItem.quantity || 0)
    }
    for (const newItem of processedItems) {
      const key = String(newItem.productId)
      stockDelta[key] = (stockDelta[key] || 0) - Number(newItem.quantitySingles || 0)
    }
    await applyStockDelta(stockDelta)
  }

  if (status === 'cancelled' && order.status !== 'cancelled' && !editingItems) {
    const stockDelta = {}
    for (const oldItem of order.items || []) {
      const key = String(oldItem.productId)
      stockDelta[key] = (stockDelta[key] || 0) + Number(oldItem.quantitySingles || oldItem.quantity || 0)
    }
    await applyStockDelta(stockDelta)
  }

  const updatedOrder = await updateOrder(orderId, updates)
  sendSuccess(res, updatedOrder)
}

async function handleDelete(req, res, orderId) {
  const order = await getOrderById(orderId)
  if (!order) {
    return res.status(404).json({
      success: false,
      error: 'Order not found',
    })
  }

  await deleteOrder(orderId)
  sendSuccess(res, { message: 'Order deleted successfully' })
}

module.exports = handler
module.exports.default = handler
