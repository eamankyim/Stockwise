import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Package, DollarSign, ShoppingCart, Users, Truck, Plus } from 'lucide-react'
import { API_BASE } from '@/lib/api'

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalRevenue: '0',
    totalProducts: 0,
    activeCustomers: 0,
    pendingOrders: 0,
  })
  const [lowStockProducts, setLowStockProducts] = useState([])
  const [recentActivity, setRecentActivity] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await fetch(`${API_BASE}/dashboard`)
        const json = await res.json()
        const data = json?.data ?? {}
        setStats({
          totalRevenue: data.totalRevenue ?? '0',
          totalProducts: data.totalProducts ?? 0,
          activeCustomers: data.activeCustomers ?? 0,
          pendingOrders: data.pendingOrders ?? 0,
        })
        setLowStockProducts(data.lowStockProducts ?? [])
        setRecentActivity(data.recentActivity ?? [])
      } catch (e) {
        setLowStockProducts([])
        setRecentActivity([])
      } finally {
        setLoading(false)
      }
    }
    fetchDashboard()
  }, [])

  const statCards = [
    { name: 'Total Revenue', value: `₵${Number(stats.totalRevenue).toFixed(2)}`, description: 'Wholesale sales', icon: DollarSign, color: 'from-green-500 to-emerald-600', href: '/reports' },
    { name: 'Total Products', value: String(stats.totalProducts), description: 'In inventory', icon: Package, color: 'from-blue-500 to-cyan-600', href: '/products' },
    { name: 'Active Customers', value: String(stats.activeCustomers), description: 'Retailer accounts', icon: Users, color: 'from-purple-500 to-pink-600', href: '/customers' },
    { name: 'Pending Orders', value: String(stats.pendingOrders), description: 'Awaiting completion', icon: ShoppingCart, color: 'from-orange-500 to-red-600', href: '/orders' },
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-600 mt-2 text-sm sm:text-base">Welcome back! Here is what is happening with your wholesale business.</p>
      </div>

      {/* Stats Grid */}
      {loading && (
        <div className="card p-8 text-center text-slate-500">Loading dashboard...</div>
      )}
      {!loading && (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon
          return (
            <Link key={stat.name} to={stat.href}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="card p-6 transition-colors duration-300 hover:border-primary-300 hover:bg-primary-50 cursor-pointer"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-1">{stat.value}</h3>
                <p className="text-sm font-semibold text-slate-900">{stat.name}</p>
                <p className="text-xs text-slate-500 mt-1">{stat.description}</p>
              </motion.div>
            </Link>
          )
        })}
      </div>
      )}

      {/* Charts and Activity */}
      {!loading && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Low Stock Alerts */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 card p-6"
        >
          <h2 className="text-xl font-bold text-slate-900 mb-6">Low Stock Alerts</h2>
          <div className="space-y-3">
            {lowStockProducts.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                <div>
                  <p className="font-semibold text-slate-900">{item.name}</p>
                  <p className="text-sm text-slate-600">Current stock: {item.stock} singles</p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-yellow-700 font-semibold">Low Stock</span>
                  <p className="text-xs text-slate-500 mt-1">Min: {item.threshold ?? 20}</p>
                </div>
              </div>
            ))}
            {lowStockProducts.length === 0 && (
              <p className="text-sm text-slate-500 py-4">No low stock items</p>
            )}
            <div className="text-center pt-2">
              <Link to="/products" className="text-sm text-primary-600 hover:text-primary-700 font-semibold">
                View All Products →
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Recent Activity */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="card p-6"
        >
          <h2 className="text-xl font-bold text-slate-900 mb-6">Recent Activity</h2>
          <div className="space-y-4">
            {recentActivity.length === 0 && (
              <p className="text-sm text-slate-500 py-4">No recent activity</p>
            )}
            {recentActivity.map((activity, index) => (
              <motion.div
                key={activity.id}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + index * 0.1 }}
                className="flex items-start space-x-3 p-3 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <div className={`w-2 h-2 rounded-full mt-2 ${
                  activity.status === 'success' ? 'bg-green-500' :
                  activity.status === 'warning' ? 'bg-yellow-500' :
                  'bg-blue-500'
                }`}></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{activity.type}</p>
                  <p className="text-sm text-slate-600 truncate">{activity.description}</p>
                  <p className="text-xs text-slate-400 mt-1">{activity.time}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
      )}

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="card p-6"
      >
        <h2 className="text-xl font-bold text-slate-900 mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/orders">
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center space-x-3 p-4 rounded-lg border-2 border-slate-200 hover:border-primary-300 hover:bg-primary-50 transition-all duration-200 cursor-pointer"
            >
              <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                <ShoppingCart className="w-5 h-5 text-primary-600" />
              </div>
              <span className="font-medium text-slate-700">New Order</span>
            </motion.div>
          </Link>
          <Link to="/products">
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center space-x-3 p-4 rounded-lg border-2 border-slate-200 hover:border-primary-300 hover:bg-primary-50 transition-all duration-200 cursor-pointer"
            >
              <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                <Plus className="w-5 h-5 text-primary-600" />
              </div>
              <span className="font-medium text-slate-700">Add Product</span>
            </motion.div>
          </Link>
          <Link to="/customers">
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center space-x-3 p-4 rounded-lg border-2 border-slate-200 hover:border-primary-300 hover:bg-primary-50 transition-all duration-200 cursor-pointer"
            >
              <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-primary-600" />
              </div>
              <span className="font-medium text-slate-700">Add Customer</span>
            </motion.div>
          </Link>
          <Link to="/suppliers">
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center space-x-3 p-4 rounded-lg border-2 border-slate-200 hover:border-primary-300 hover:bg-primary-50 transition-all duration-200 cursor-pointer"
            >
              <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                <Truck className="w-5 h-5 text-primary-600" />
              </div>
              <span className="font-medium text-slate-700">Add Supplier</span>
            </motion.div>
          </Link>
        </div>
      </motion.div>
    </div>
  )
}
