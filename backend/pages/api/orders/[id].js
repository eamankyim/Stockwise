const { getOrderById, updateOrder, deleteOrder } = require('../../../lib/db')
const { cors, handleError, sendSuccess, rateLimit, requestLogger } = require('../../../lib/middleware')

module.exports = async function handler(req, res) {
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

async function handlePut(req, res, orderId) {
  const { status } = req.body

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

  const updates = {}
  if (status) updates.status = status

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
