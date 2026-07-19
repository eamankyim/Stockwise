const { getProducts, getCustomers, getOrders } = require('../../../lib/db')
const { cors, handleError, sendSuccess, rateLimit, requestLogger, logger } = require('../../../lib/middleware')

async function handler(req, res) {
  try {
    logger.debug('Dashboard API handler started', { method: req.method })

    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json')
    }

    requestLogger(req, res)
    if (cors(req, res)) return
    if (rateLimit(req, res)) return

    if (req.method !== 'GET') {
      logger.warn('Method not allowed', { method: req.method })
      if (!res.headersSent) {
        res.setHeader('Allow', ['GET'])
        return res.status(405).json({ success: false, error: `Method ${req.method} not allowed` })
      }
      return
    }

    logger.debug('Fetching dashboard data')
    const products = await getProducts() || []
    const customers = await getCustomers() || []
    const orders = await getOrders() || []
    
    logger.debug('Data fetched', {
      productsCount: products.length,
      customersCount: customers.length,
      ordersCount: orders.length
    })

    // Calculate stats
    const totalRevenue = orders
      .filter(order => order.status === 'completed')
      .reduce((sum, order) => sum + order.totalAmount, 0)

    const totalProducts = products.length
    const activeCustomers = customers.filter(c => c.status === 'active').length
    const pendingOrders = orders.filter(o => o.status === 'pending').length

    // Low stock products
    const lowStockProducts = products.filter(p => p.status === 'low-stock' || p.status === 'out-of-stock')

    // Recent activity (last 10 orders)
    const recentOrders = orders
      .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date))
      .slice(0, 10)
      .map(order => ({
        id: order.id,
        type: 'Order',
        description: `${order.orderNumber} from ${order.customerName}`,
        time: getTimeAgo(order.createdAt || order.date),
        status: order.status === 'completed' ? 'success' : order.status === 'pending' ? 'warning' : 'info',
      }))

    const stats = {
      totalRevenue: totalRevenue.toFixed(2),
      totalProducts,
      activeCustomers,
      pendingOrders,
      lowStockProducts: lowStockProducts.map(p => ({
        name: p.name,
        stock: p.stock,
        threshold: 20,
      })),
      recentActivity: recentOrders,
    }

    logger.debug('Dashboard stats calculated', {
      totalRevenue: stats.totalRevenue,
      totalProducts: stats.totalProducts,
      activeCustomers: stats.activeCustomers
    })
    
    sendSuccess(res, stats)
  } catch (error) {
    logger.error('Error in dashboard handler', {
      error: error.message,
      code: error.code,
      stack: error.stack
    })
    handleError(res, error)
  }
}

module.exports = handler
module.exports.default = handler

function getTimeAgo(dateString) {
  const now = new Date()
  const date = new Date(dateString)
  const diffInSeconds = Math.floor((now - date) / 1000)

  if (diffInSeconds < 60) {
    return 'Just now'
  } else if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60)
    return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`
  } else if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600)
    return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
  } else {
    const days = Math.floor(diffInSeconds / 86400)
    return `${days} ${days === 1 ? 'day' : 'days'} ago`
  }
}
