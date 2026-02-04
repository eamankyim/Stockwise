import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Search, ShoppingCart, X, CheckCircle2, Clock, XCircle, DollarSign, Package } from 'lucide-react'
import { API_BASE } from '@/lib/api'

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState('')
  const [orderItems, setOrderItems] = useState([])
  const [selectedProduct, setSelectedProduct] = useState('')
  const [quantity, setQuantity] = useState(1)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [ordersRes, productsRes, customersRes] = await Promise.all([
          fetch(`${API_BASE}/orders`),
          fetch(`${API_BASE}/products`),
          fetch(`${API_BASE}/customers`),
        ])
        const ordersData = await ordersRes.json()
        const productsData = await productsRes.json()
        const customersData = await customersRes.json()
        setOrders(ordersData?.data ?? [])
        setProducts(productsData?.data ?? [])
        setCustomers(customersData?.data ?? [])
      } catch (e) {
        setOrders([])
        setProducts([])
        setCustomers([])
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const filteredOrders = orders.filter(order => {
    const matchesSearch = 
      order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const handleAddItem = () => {
    if (!selectedProduct || quantity <= 0) return
    
    const product = products.find(p => p.id === Number(selectedProduct))
    if (!product) return

    const existingItemIndex = orderItems.findIndex(item => item.productId === product.id)
    
    if (existingItemIndex >= 0) {
      const updatedItems = [...orderItems]
      updatedItems[existingItemIndex].quantity += Number(quantity)
      updatedItems[existingItemIndex].subtotal = updatedItems[existingItemIndex].quantity * updatedItems[existingItemIndex].unitPrice
      setOrderItems(updatedItems)
    } else {
      const newItem = {
        productId: product.id,
        productName: product.name,
        quantity: Number(quantity),
        unitPrice: product.wholesalePrice,
        subtotal: product.wholesalePrice * Number(quantity),
      }
      setOrderItems([...orderItems, newItem])
    }
    
    setSelectedProduct('')
    setQuantity(1)
  }

  const handleRemoveItem = (productId) => {
    setOrderItems(orderItems.filter(item => item.productId !== productId))
  }

  const handleCreateOrder = async () => {
    if (!selectedCustomer || orderItems.length === 0) return

    const customer = customers.find(c => c.id === Number(selectedCustomer))
    if (!customer) return

    const items = orderItems.map(({ productId, quantity }) => ({ productId, quantity }))

    try {
      const res = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: customer.id,
          status: 'pending',
          items,
        }),
      })
      if (res.ok) {
        const { data } = await res.json()
        setOrders([...orders, data])
        handleCloseModal()
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setSelectedCustomer('')
    setOrderItems([])
    setSelectedProduct('')
    setQuantity(1)
  }

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE}/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      if (res.ok) {
        const { data } = await res.json()
        setOrders(orders.map(o => (o.id === orderId ? data : o)))
      }
    } catch (err) {
      console.error(err)
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-green-600" />
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-600" />
      case 'cancelled':
        return <XCircle className="w-4 h-4 text-red-600" />
      default:
        return null
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-700 border-green-200'
      case 'pending':
        return 'bg-yellow-100 text-yellow-700 border-yellow-200'
      case 'cancelled':
        return 'bg-red-100 text-red-700 border-red-200'
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Orders</h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">Manage bulk wholesale orders</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowModal(true)}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>New Order</span>
        </motion.button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search orders..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field w-auto min-w-[150px]"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Orders List */}
      {loading && (
        <div className="card p-8 text-center text-slate-500">Loading orders...</div>
      )}
      {!loading && (
      <div className="space-y-4">
        <AnimatePresence>
          {filteredOrders.map((order, index) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: index * 0.05 }}
              className="card p-6 transition-colors duration-300"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <h3 className="text-lg font-bold text-slate-900">{order.orderNumber}</h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border flex items-center space-x-1 shrink-0 ${getStatusColor(order.status)}`}>
                      {getStatusIcon(order.status)}
                      <span>{order.status}</span>
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 truncate">
                    Customer: <span className="font-semibold text-slate-900">{order.customerName}</span>
                  </p>
                  <p className="text-sm text-slate-600">
                    Date: <span className="font-semibold text-slate-900">
                      {new Date(order.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                  </p>
                </div>
                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  <div className="flex items-center space-x-1">
                    <DollarSign className="w-5 h-5 text-slate-400" />
                    <span className="text-xl sm:text-2xl font-bold text-slate-900">₵{order.totalAmount.toFixed(2)}</span>
                  </div>
                  {order.status === 'pending' && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleUpdateStatus(order.id, 'completed')}
                        className="px-3 py-2 sm:py-1.5 text-xs font-semibold bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors min-h-[44px] sm:min-h-0"
                      >
                        Complete
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(order.id, 'cancelled')}
                        className="px-3 py-2 sm:py-1.5 text-xs font-semibold bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors min-h-[44px] sm:min-h-0"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="border-t border-slate-200 pt-4">
                <h4 className="text-sm font-semibold text-slate-700 mb-3">Order Items:</h4>
                <div className="space-y-2">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <Package className="w-4 h-4 text-slate-400" />
                        <span className="text-sm text-slate-700">{item.productName}</span>
                        <span className="text-xs text-slate-500">x{item.quantity}</span>
                      </div>
                      <span className="text-sm font-semibold text-slate-900">₵{item.subtotal.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      )}

      {!loading && filteredOrders.length === 0 && (
        <div className="card p-12 text-center">
          <ShoppingCart className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">No orders found</p>
        </div>
      )}

      {/* Create Order Modal */}
      <AnimatePresence>
        {showModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCloseModal}
              className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="card max-w-2xl w-full p-4 sm:p-6 max-h-[90vh] overflow-y-auto mx-2 sm:mx-4"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-slate-900">Create New Order</h2>
                  <button
                    onClick={handleCloseModal}
                    className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <X className="w-5 h-5 text-slate-600" />
                  </button>
                </div>

                <div className="space-y-6">
                  {/* Customer Selection */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Select Customer</label>
                    <select
                      value={selectedCustomer}
                      onChange={(e) => setSelectedCustomer(e.target.value)}
                      className="input-field"
                      required
                    >
                      <option value="">Choose a customer...</option>
                      {customers.map(customer => (
                        <option key={customer.id} value={customer.id}>{customer.businessName}</option>
                      ))}
                    </select>
                  </div>

                  {/* Add Products */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Add Products</label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <select
                        value={selectedProduct}
                        onChange={(e) => setSelectedProduct(e.target.value)}
                        className="input-field flex-1 min-w-0"
                      >
                        <option value="">Select product...</option>
                        {products.map(product => (
                          <option key={product.id} value={product.id}>
                            {product.name} - ₵{product.wholesalePrice} (Stock: {product.stock})
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min="1"
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          className="input-field w-20 sm:w-24 shrink-0"
                          placeholder="Qty"
                        />
                        <button
                          type="button"
                          onClick={handleAddItem}
                          className="btn-primary px-4 flex-1 sm:flex-initial min-h-[44px]"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Order Items List */}
                  {orderItems.length > 0 && (
                    <div className="border-t border-slate-200 pt-4">
                      <h4 className="text-sm font-semibold text-slate-700 mb-3">Order Items:</h4>
                      <div className="space-y-2">
                        {orderItems.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                            <div>
                              <span className="text-sm font-semibold text-slate-900">{item.productName}</span>
                              <div className="text-xs text-slate-500 mt-1">
                                {item.quantity} x ₵{item.unitPrice.toFixed(2)}
                              </div>
                            </div>
                            <div className="flex items-center space-x-3">
                              <span className="text-sm font-bold text-slate-900">₵{item.subtotal.toFixed(2)}</span>
                              <button
                                onClick={() => handleRemoveItem(item.productId)}
                                className="p-1 rounded-lg hover:bg-red-50 transition-colors"
                              >
                                <X className="w-4 h-4 text-red-600" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 pt-4 border-t border-slate-200 flex items-center justify-between">
                        <span className="text-lg font-semibold text-slate-700">Total:</span>
                        <span className="text-2xl font-bold text-slate-900">
                          ₵{orderItems.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="flex space-x-3 pt-4">
                    <button
                      type="button"
                      onClick={handleCloseModal}
                      className="btn-secondary flex-1"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleCreateOrder}
                      disabled={!selectedCustomer || orderItems.length === 0}
                      className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Create Order
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
