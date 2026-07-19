const { getOrders, getProducts, getCustomers } = require('../../../lib/db')
const { cors, handleError, sendSuccess, rateLimit, requestLogger } = require('../../../lib/middleware')

const handler = async function (req, res) {
  requestLogger(req, res)
  if (cors(req, res)) return
  if (rateLimit(req, res)) return

  try {
    if (req.method !== 'GET') {
      res.setHeader('Allow', ['GET'])
      return res.status(405).json({ success: false, error: `Method ${req.method} not allowed` })
    }

    const { type, startDate, endDate } = req.query

    const orders = await getOrders()
    const products = await getProducts()
    const customers = await getCustomers()

    let reportData = {}

    switch (type) {
      case 'sales':
        reportData = generateSalesReport(orders, startDate, endDate)
        break
      case 'products':
        reportData = generateProductReport(products, orders)
        break
      case 'customers':
        reportData = generateCustomerReport(customers, orders)
        break
      default:
        // Return all reports
        reportData = {
          sales: generateSalesReport(orders, startDate, endDate),
          products: generateProductReport(products, orders),
          customers: generateCustomerReport(customers, orders),
        }
    }

    sendSuccess(res, reportData)
  } catch (error) {
    handleError(res, error)
  }
}

module.exports = handler
module.exports.default = handler

function generateSalesReport(orders, startDate, endDate) {
  let filteredOrders = orders

  if (startDate || endDate) {
    filteredOrders = orders.filter(order => {
      const orderDate = new Date(order.date || order.createdAt)
      if (startDate) {
        const start = new Date(startDate)
        start.setHours(0, 0, 0, 0)
        if (orderDate < start) return false
      }
      if (endDate) {
        const end = new Date(endDate)
        end.setHours(23, 59, 59, 999)
        if (orderDate > end) return false
      }
      return true
    })
  }

  const totalSales = filteredOrders.reduce((sum, order) => sum + order.totalAmount, 0)
  const completedSales = filteredOrders
    .filter(order => order.status === 'completed')
    .reduce((sum, order) => sum + order.totalAmount, 0)

  return {
    totalOrders: filteredOrders.length,
    completedOrders: filteredOrders.filter(o => o.status === 'completed').length,
    pendingOrders: filteredOrders.filter(o => o.status === 'pending').length,
    cancelledOrders: filteredOrders.filter(o => o.status === 'cancelled').length,
    totalRevenue: totalSales,
    completedRevenue: completedSales,
    averageOrderValue: filteredOrders.length > 0 ? totalSales / filteredOrders.length : 0,
  }
}

function generateProductReport(products, orders) {
  const productSales = {}

  orders.forEach(order => {
    if (order.status === 'completed') {
      order.items.forEach(item => {
        const quantitySingles = item.quantitySingles ?? item.quantity ?? 0
        if (!productSales[item.productId]) {
          productSales[item.productId] = {
            productId: item.productId,
            productName: item.productName,
            totalQuantity: 0,
            totalRevenue: 0,
          }
        }
        productSales[item.productId].totalQuantity += quantitySingles
        productSales[item.productId].totalRevenue += item.subtotal
      })
    }
  })

  const topProducts = Object.values(productSales)
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, 10)

  return {
    totalProducts: products.length,
    inStock: products.filter(p => p.status === 'in-stock').length,
    lowStock: products.filter(p => p.status === 'low-stock').length,
    outOfStock: products.filter(p => p.status === 'out-of-stock').length,
    topSellingProducts: topProducts,
  }
}

function generateCustomerReport(customers, orders) {
  const customerOrders = {}

  orders.forEach(order => {
    // Customer sales should reflect completed revenue only
    if (order.status !== 'completed') return
    if (!customerOrders[order.customerId]) {
      customerOrders[order.customerId] = {
        customerId: order.customerId,
        customerName: order.customerName,
        totalOrders: 0,
        totalSpent: 0,
      }
    }
    customerOrders[order.customerId].totalOrders++
    customerOrders[order.customerId].totalSpent += order.totalAmount
  })

  const topCustomers = Object.values(customerOrders)
    .sort((a, b) => b.totalSpent - a.totalSpent)
    .slice(0, 10)

  return {
    totalCustomers: customers.length,
    activeCustomers: customers.filter(c => c.status === 'active').length,
    inactiveCustomers: customers.filter(c => c.status === 'inactive').length,
    topCustomers,
  }
}
