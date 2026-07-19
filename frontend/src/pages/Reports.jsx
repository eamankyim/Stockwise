import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FileText, DollarSign, ShoppingCart, Package, TrendingUp, Download } from 'lucide-react'

import { API_BASE } from '@/lib/api'

const emptySalesData = {
  totalSales: 0,
  totalOrders: 0,
  completedOrders: 0,
  pendingOrders: 0,
  averageOrderValue: 0,
}

function downloadCSV(content, filename) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

export default function Reports() {
  const [dateRange, setDateRange] = useState('all')
  const [salesData, setSalesData] = useState(emptySalesData)
  const [topProducts, setTopProducts] = useState([])
  const [lowStockProducts, setLowStockProducts] = useState([])
  const [customerSales, setCustomerSales] = useState([])
  const [isExporting, setIsExporting] = useState(false)

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const now = new Date()
        let startDate = ''
        let endDate = ''

        if (dateRange === 'today') {
          startDate = now.toISOString().slice(0, 10)
          endDate = startDate
        } else if (dateRange === 'week') {
          const start = new Date(now)
          start.setDate(now.getDate() - 6)
          startDate = start.toISOString().slice(0, 10)
          endDate = now.toISOString().slice(0, 10)
        } else if (dateRange === 'month') {
          const start = new Date(now.getFullYear(), now.getMonth(), 1)
          startDate = start.toISOString().slice(0, 10)
          endDate = now.toISOString().slice(0, 10)
        } else if (dateRange === 'year') {
          const start = new Date(now.getFullYear(), 0, 1)
          startDate = start.toISOString().slice(0, 10)
          endDate = now.toISOString().slice(0, 10)
        }

        const params = new URLSearchParams()
        if (startDate) params.set('startDate', startDate)
        if (endDate) params.set('endDate', endDate)
        const reportsUrl = `${API_BASE}/reports${params.toString() ? `?${params.toString()}` : ''}`

        const [reportsRes, productsRes] = await Promise.all([
          fetch(reportsUrl),
          fetch(`${API_BASE}/products`),
        ])

        const reportsJson = await reportsRes.json().catch(() => ({}))
        const productsJson = await productsRes.json().catch(() => ({}))

        if (!reportsRes.ok) throw new Error(reportsJson?.error || 'Failed to load reports')

        const data = reportsJson?.data ?? {}

        setSalesData({
          totalSales: data?.sales?.completedRevenue ?? data?.sales?.totalRevenue ?? 0,
          totalOrders: data?.sales?.totalOrders ?? 0,
          completedOrders: data?.sales?.completedOrders ?? 0,
          pendingOrders: data?.sales?.pendingOrders ?? 0,
          averageOrderValue: data?.sales?.averageOrderValue ?? 0,
        })

        setTopProducts(
          (data?.products?.topSellingProducts ?? []).map((p) => ({
            name: p.productName,
            quantity: p.totalQuantity,
            revenue: p.totalRevenue,
          }))
        )

        const productList = productsJson?.data ?? []
        setLowStockProducts(
          productList
            .filter((p) => p.status === 'low-stock' || p.status === 'out-of-stock')
            .map((p) => ({ name: p.name, stock: p.stock ?? 0, threshold: p.minOrderQty ?? 20 }))
        )

        setCustomerSales(
          (data?.customers?.topCustomers ?? []).map((c) => ({
            customer: c.customerName,
            orders: c.totalOrders,
            total: c.totalSpent ?? 0,
          }))
        )
      } catch (_) {
        setSalesData(emptySalesData)
        setTopProducts([])
        setLowStockProducts([])
        setCustomerSales([])
      }
    }
    fetchReports()
  }, [dateRange])

  const handleExport = () => {
    setIsExporting(true)
    const timestamp = new Date().toISOString().slice(0, 10)
    const lines = []

    lines.push('StockWISE Report')
    lines.push(`Generated: ${new Date().toLocaleString()}`)
    lines.push(`Date Range: ${dateRange}`)
    lines.push('')

    lines.push('Sales Summary')
    lines.push('Metric,Value')
    lines.push(`Total Sales,₵${salesData.totalSales.toFixed(2)}`)
    lines.push(`Total Orders,${salesData.totalOrders}`)
    lines.push(`Completed Orders,${salesData.completedOrders}`)
    lines.push(`Pending Orders,${salesData.pendingOrders}`)
    lines.push(`Avg Order Value,₵${salesData.averageOrderValue.toFixed(2)}`)
    lines.push('')

    lines.push('Top Selling Products')
    lines.push('Product,Quantity Sold (Singles),Revenue (₵)')
    topProducts.forEach((p) => {
      lines.push(`"${p.name}",${p.quantity ?? 0},${(p.revenue ?? 0).toFixed(2)}`)
    })
    lines.push('')

    lines.push('Customer Sales')
    lines.push('Customer,Orders,Total (₵)')
    customerSales.forEach((c) => {
      lines.push(`"${c.customer}",${c.orders ?? 0},${(c.total ?? 0).toFixed(2)}`)
    })
    lines.push('')

    lines.push('Low Stock Alerts')
    lines.push('Product,Current Stock (Singles),Threshold (Singles),Status')
    lowStockProducts.forEach((p) => {
      const status = p.stock === 0 ? 'Out of Stock' : 'Low Stock'
      lines.push(`"${p.name}",${p.stock},${p.threshold},${status}`)
    })

    downloadCSV(lines.join('\n'), `stockwise-report-${timestamp}.csv`)
    setIsExporting(false)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Reports</h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">View your wholesale business reports</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="input-field w-full sm:w-auto sm:min-w-[150px]"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="year">This Year</option>
          </select>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleExport}
            disabled={isExporting}
            className="btn-secondary flex items-center justify-center space-x-2 disabled:opacity-50 min-h-[44px]"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? 'Exporting...' : 'Export'}</span>
          </motion.button>
        </div>
      </div>

      {/* Sales Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mb-1">₵{salesData.totalSales.toFixed(2)}</h3>
          <p className="text-sm font-semibold text-slate-900">Total Sales</p>
          <p className="text-xs text-slate-500 mt-1">Wholesale revenue</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center">
              <ShoppingCart className="w-6 h-6 text-white" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mb-1">{salesData.totalOrders}</h3>
          <p className="text-sm font-semibold text-slate-900">Total Orders</p>
          <p className="text-xs text-slate-500 mt-1">{salesData.completedOrders} completed</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mb-1">₵{salesData.averageOrderValue.toFixed(2)}</h3>
          <p className="text-sm font-semibold text-slate-900">Avg Order Value</p>
          <p className="text-xs text-slate-500 mt-1">Per order</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center">
              <Package className="w-6 h-6 text-white" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mb-1">{lowStockProducts.length}</h3>
          <p className="text-sm font-semibold text-slate-900">Low Stock Items</p>
          <p className="text-xs text-slate-500 mt-1">Need attention</p>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Selling Products */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="card p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-900">Top Selling Products</h2>
            <TrendingUp className="w-6 h-6 text-primary-600" />
          </div>
          <div className="space-y-4">
            {topProducts.length === 0 && (
              <p className="text-sm text-slate-500 py-4">No sales data yet</p>
            )}
            {topProducts.map((product, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div>
                  <p className="font-semibold text-slate-900">{product.name}</p>
                  <p className="text-sm text-slate-500">Quantity sold: {product.quantity} singles</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-900">₵{(product.revenue ?? 0).toFixed(2)}</p>
                  <p className="text-xs text-slate-500">Revenue</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Customer Sales Summary */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="card p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-900">Customer Sales</h2>
            <FileText className="w-6 h-6 text-primary-600" />
          </div>
          <div className="space-y-4">
            {customerSales.length === 0 && (
              <p className="text-sm text-slate-500 py-4">No customer sales data yet</p>
            )}
            {customerSales.map((customer, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div>
                  <p className="font-semibold text-slate-900">{customer.customer}</p>
                  <p className="text-sm text-slate-500">{customer.orders} order(s)</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-900">₵{(customer.total ?? 0).toFixed(2)}</p>
                  <p className="text-xs text-slate-500">Total</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Low Stock Alerts */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="card p-4 sm:p-6"
      >
        <h2 className="text-xl font-bold text-slate-900 mb-4 sm:mb-6">Low Stock Alerts</h2>
        {/* Mobile: Card layout */}
        <div className="md:hidden space-y-3">
          {lowStockProducts.length === 0 && (
            <p className="py-8 text-center text-slate-500">No low stock items</p>
          )}
          {lowStockProducts.map((product, index) => (
            <div key={index} className="p-4 rounded-lg border border-slate-200 bg-slate-50/50">
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="font-semibold text-slate-900">{product.name}</span>
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
                  product.stock === 0 ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {product.stock === 0 ? 'Out of Stock' : 'Low Stock'}
                </span>
              </div>
              <div className="flex gap-4 text-sm text-slate-600">
                <span>Stock: {product.stock} singles</span>
                <span>Min: {product.threshold} singles</span>
              </div>
            </div>
          ))}
        </div>
        {/* Desktop: Table layout */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Product</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Current Stock</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Minimum Threshold</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {lowStockProducts.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                    No low stock items
                  </td>
                </tr>
              )}
              {lowStockProducts.map((product, index) => (
                <tr key={index} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="font-semibold text-slate-900">{product.name}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-slate-600">{product.stock} singles</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-slate-600">{product.threshold} singles</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      product.stock === 0 
                        ? 'bg-red-100 text-red-700' 
                        : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {product.stock === 0 ? 'Out of Stock' : 'Low Stock'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  )
}
