import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Search, ShoppingCart, X, CheckCircle2, Clock, XCircle, DollarSign, Package, Phone, MessageCircle, Pencil } from 'lucide-react'
import { API_BASE } from '@/lib/api'
import { log, logApi, logApiResponse, logError } from '@/lib/debug'

const WIZARD_STEPS = [
  [1, 'Customer'],
  [2, 'Channel'],
  [3, 'Pickup/Delivery'],
  [4, 'Items'],
  [5, 'Review'],
  [6, 'Pay'],
  [7, 'Create'],
]

const PAYMENT_METHODS = [
  ['cash', 'Cash'],
  ['mobile_money', 'Mobile Money'],
  ['bank', 'Bank'],
  ['credit', 'Credit'],
  ['other', 'Other'],
]

const PAYMENT_STATUSES = [
  ['unpaid', 'Unpaid'],
  ['paid', 'Paid'],
  ['partial', 'Partial'],
  ['on_credit', 'On Credit'],
]

function digitsOnly(phone) {
  return String(phone || '').replace(/\D/g, '')
}

function telHref(phone) {
  const cleaned = String(phone || '').replace(/[^\d+]/g, '')
  return cleaned ? `tel:${cleaned}` : ''
}

/** WhatsApp wa.me needs country-code digits (no +). Ghana local 0XXXXXXXXX → 233XXXXXXXXX. */
function toWhatsAppDigits(phone) {
  let digits = digitsOnly(phone)
  if (!digits) return ''
  if (digits.startsWith('0')) {
    digits = `233${digits.slice(1)}`
  }
  return digits
}

function whatsappHref(phone) {
  const digits = toWhatsAppDigits(phone)
  return digits ? `https://wa.me/${digits}` : ''
}

function formatUnitLabel(quantityUnit, singlesPerPack, quantityEntered) {
  const qty = Number(quantityEntered || 0)
  const pack = Number(singlesPerPack || 1)
  if (quantityUnit === 'single' || pack <= 1) {
    return qty === 1 ? 'single' : 'singles'
  }
  if (pack === 12) return qty === 1 ? 'dozen' : 'dozens'
  if (pack === 10) return qty === 1 ? 'bundle' : 'bundles'
  if (pack === 6) return qty === 1 ? 'half-dozen' : 'half-dozens'
  return qty === 1 ? `pack (${pack})` : `packs (${pack} ea)`
}

function sellAsToUnit(sellAs, product, customPackSize) {
  const productPack = Number(product?.singlesPerPack || 1)
  switch (sellAs) {
    case 'half_dozen':
      return { quantityUnit: 'pack', singlesPerPack: 6 }
    case 'dozen':
      return { quantityUnit: 'pack', singlesPerPack: 12 }
    case 'bundle':
      return { quantityUnit: 'pack', singlesPerPack: 10 }
    case 'product_pack':
      return { quantityUnit: 'pack', singlesPerPack: Math.max(productPack, 2) }
    case 'custom': {
      const custom = Number(customPackSize || productPack || 2)
      return { quantityUnit: 'pack', singlesPerPack: Math.max(custom, 2) }
    }
    default:
      return { quantityUnit: 'single', singlesPerPack: 1 }
  }
}

function getCustomerMaxCredit(customer) {
  return Number(customer?.maxCreditAmount ?? customer?.creditLimit ?? 0)
}

function getUsedCredit(orders, customerId, excludeOrderId = null) {
  return (orders || []).reduce((sum, order) => {
    if (String(order.customerId) !== String(customerId)) return sum
    if (excludeOrderId != null && String(order.id) === String(excludeOrderId)) return sum
    if (order.status === 'cancelled') return sum
    if (!(order.paymentMethod === 'credit' || order.paymentStatus === 'on_credit')) return sum
    return sum + Number(order.totalAmount || 0)
  }, 0)
}

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [editingOrderId, setEditingOrderId] = useState(null)
  const [wizardStep, setWizardStep] = useState(1)
  const [selectedCustomer, setSelectedCustomer] = useState('')
  const [orderChannel, setOrderChannel] = useState('in_person')
  const [fulfillmentType, setFulfillmentType] = useState('pickup')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [deliveryNotes, setDeliveryNotes] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [paymentStatus, setPaymentStatus] = useState('unpaid')
  const [orderItems, setOrderItems] = useState([])
  const [selectedProduct, setSelectedProduct] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [sellAs, setSellAs] = useState('single')
  const [customPackSize, setCustomPackSize] = useState(12)
  const [error, setError] = useState('')
  const [customersError, setCustomersError] = useState('')
  const [productsError, setProductsError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const enquiryPhone = import.meta.env.VITE_ENQUIRY_PHONE || import.meta.env.VITE_SUPPORT_PHONE || '0545865275'
  const whatsappPhone = import.meta.env.VITE_WHATSAPP_PHONE || enquiryPhone || '233545865275'

  const fetchProducts = async () => {
    if (!API_BASE) {
      log('fetchProducts: API_BASE not set, skipping')
      return
    }
    setProductsError('')
    const url = `${API_BASE}/products`
    logApi('fetchProducts', url)
    try {
      const res = await fetch(url)
      const text = await res.text()
      let data
      try { data = text ? JSON.parse(text) : {} } catch { data = {} }
      logApiResponse('fetchProducts', res, data?.data)
      if (!res.ok) {
        logError('fetchProducts failed', { status: res.status, error: data?.error })
        setProductsError(data?.error || `Failed to load products (${res.status})`)
        return
      }
      const list = Array.isArray(data?.data) ? data.data : (data?.data ?? [])
      setProducts(Array.isArray(list) ? list : [])
      log('fetchProducts: loaded', list?.length ?? 0, 'products')
    } catch (e) {
      logError('fetchProducts', e)
      setProductsError('Could not load products. Check your connection.')
      setProducts([])
    }
  }

  const fetchCustomers = async () => {
    if (!API_BASE) {
      log('fetchCustomers: API_BASE not set')
      setCustomersError('API URL not configured. Check VITE_API_URL.')
      return
    }
    setCustomersError('')
    const url = `${API_BASE}/customers`
    logApi('fetchCustomers', url)
    try {
      const res = await fetch(url)
      const text = await res.text()
      let data
      try { data = text ? JSON.parse(text) : {} } catch { data = {} }
      logApiResponse('fetchCustomers', res, data?.data)
      if (!res.ok) {
        logError('fetchCustomers failed', { status: res.status, error: data?.error })
        setCustomersError(data?.error || `Failed to load customers (${res.status})`)
        return
      }
      const list = Array.isArray(data?.data) ? data.data : (data?.data ?? [])
      setCustomers(Array.isArray(list) ? list : [])
      log('fetchCustomers: loaded', list?.length ?? 0, 'customers')
    } catch (e) {
      logError('fetchCustomers', e)
      setCustomersError('Could not load customers. Check your connection.')
      setCustomers([])
    }
  }

  useEffect(() => {
    const fetchData = async () => {
      if (!API_BASE) {
        log('fetchData: API_BASE not set, skipping initial load')
        setLoading(false)
        return
      }
      logApi('fetchData (orders)', `${API_BASE}/orders`)
      try {
        const [ordersRes, productsRes, customersRes] = await Promise.all([
          fetch(`${API_BASE}/orders`),
          fetch(`${API_BASE}/products`),
          fetch(`${API_BASE}/customers`),
        ])
        const parseSafe = async (res) => {
          const text = await res.text()
          try { return text ? JSON.parse(text) : {} } catch { return {} }
        }
        const ordersData = await parseSafe(ordersRes)
        const productsData = await parseSafe(productsRes)
        const customersData = await parseSafe(customersRes)
        logApiResponse('fetchData orders', ordersRes, ordersData?.data)
        setOrders(Array.isArray(ordersData?.data) ? ordersData.data : [])
        const prodList = Array.isArray(productsData?.data) ? productsData.data : (productsData?.data ?? [])
        setProducts(Array.isArray(prodList) ? prodList : [])
        const custList = Array.isArray(customersData?.data) ? customersData.data : (customersData?.data ?? [])
        setCustomers(Array.isArray(custList) ? custList : [])
        if (!productsRes.ok) setProductsError(productsData?.error || 'Failed to load products')
        if (!customersRes.ok) setCustomersError(customersData?.error || 'Failed to load customers')
      } catch (e) {
        logError('fetchData', e)
        setOrders([])
        setProducts([])
        setCustomers([])
        setProductsError('Could not load products. Check your connection.')
        setCustomersError('Could not load customers. Check your connection.')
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

  const selectedCustomerDetails = customers.find(c => String(c.id) === String(selectedCustomer))
  const selectedProductDetails = products.find(p => String(p.id) === String(selectedProduct))
  const orderTotal = orderItems.reduce((sum, item) => sum + item.subtotal, 0)
  const usedCredit = useMemo(
    () => (selectedCustomer ? getUsedCredit(orders, selectedCustomer, editingOrderId) : 0),
    [orders, selectedCustomer, editingOrderId]
  )
  const maxCredit = getCustomerMaxCredit(selectedCustomerDetails)
  const availableCredit = Math.max(0, maxCredit - usedCredit)

  const callPhone = selectedCustomerDetails?.phone || enquiryPhone
  const waPhone = selectedCustomerDetails?.phone || whatsappPhone || enquiryPhone
  const callHref = telHref(callPhone)
  const waHref = whatsappHref(waPhone)

  const hasDraftWork = Boolean(
    selectedCustomer ||
    orderItems.length > 0 ||
    deliveryAddress.trim() ||
    deliveryNotes.trim() ||
    paymentMethod !== 'cash' ||
    paymentStatus !== 'unpaid'
  )

  const resetOrderDraft = () => {
    setEditingOrderId(null)
    setWizardStep(1)
    setSelectedCustomer('')
    setOrderChannel('in_person')
    setFulfillmentType('pickup')
    setDeliveryAddress('')
    setDeliveryNotes('')
    setPaymentMethod('cash')
    setPaymentStatus('unpaid')
    setOrderItems([])
    setSelectedProduct('')
    setQuantity(1)
    setSellAs('single')
    setCustomPackSize(12)
    setError('')
    setSubmitting(false)
  }

  const handleCloseModal = (force = false) => {
    if (!force && hasDraftWork) {
      const ok = window.confirm('Discard this order draft? Your cart and selections will be lost.')
      if (!ok) return
    }
    setShowModal(false)
    resetOrderDraft()
  }

  const handleNextStep = () => {
    setError('')
    if (wizardStep === 1 && !selectedCustomer) {
      setError('Select a customer to continue.')
      return
    }
    if (wizardStep === 3 && fulfillmentType === 'delivery' && !deliveryAddress.trim()) {
      setError('Enter a delivery address to continue.')
      return
    }
    if (wizardStep === 4 && orderItems.length === 0) {
      setError('Add at least one item before reviewing the order.')
      return
    }
    if (wizardStep === 6) {
      if (paymentMethod === 'credit' || paymentStatus === 'on_credit') {
        if (maxCredit <= 0) {
          setError('This customer has no max credit set. Update the customer or choose another payment.')
          return
        }
        if (orderTotal > availableCredit) {
          setError(`Order total ₵${orderTotal.toFixed(2)} exceeds available credit ₵${availableCredit.toFixed(2)}.`)
          return
        }
      }
    }
    setWizardStep(Math.min(wizardStep + 1, 7))
  }

  const handleBackStep = () => {
    setError('')
    setWizardStep(Math.max(wizardStep - 1, 1))
  }

  const handleAddItem = () => {
    if (!selectedProduct || quantity <= 0) return

    const product = products.find(p => String(p.id) === String(selectedProduct))
    if (!product) return

    const { quantityUnit, singlesPerPack } = sellAsToUnit(sellAs, product, customPackSize)
    const enteredQuantity = Number(quantity)
    const quantitySingles = quantityUnit === 'pack' ? enteredQuantity * singlesPerPack : enteredQuantity

    if (!Number.isInteger(enteredQuantity) || enteredQuantity <= 0) {
      setError('Quantity must be a positive whole number.')
      return
    }

    if (quantityUnit === 'pack' && singlesPerPack <= 1) {
      setError('Pack / bundle size must be greater than 1.')
      return
    }

    const editingOrder = editingOrderId ? orders.find(o => o.id === editingOrderId) : null
    const reserved = (editingOrder?.items || [])
      .filter(i => String(i.productId) === String(product.id))
      .reduce((sum, i) => sum + Number(i.quantitySingles || i.quantity || 0), 0)
    const availableStock = Number(product.stock || 0) + reserved

    const existingItemIndex = orderItems.findIndex(item =>
      String(item.productId) === String(product.id) &&
      item.quantityUnit === quantityUnit &&
      Number(item.singlesPerPack) === singlesPerPack
    )

    const nextTotalSingles = existingItemIndex >= 0
      ? orderItems[existingItemIndex].quantitySingles + quantitySingles
      : quantitySingles

    if (nextTotalSingles > availableStock) {
      setError(`Only ${availableStock} singles are available for ${product.name}.`)
      return
    }

    if (existingItemIndex >= 0) {
      const updatedItems = [...orderItems]
      updatedItems[existingItemIndex].quantityEntered += enteredQuantity
      updatedItems[existingItemIndex].quantity = nextTotalSingles
      updatedItems[existingItemIndex].quantitySingles = nextTotalSingles
      updatedItems[existingItemIndex].subtotal = nextTotalSingles * updatedItems[existingItemIndex].unitPrice
      setOrderItems(updatedItems)
    } else {
      setOrderItems([...orderItems, {
        productId: product.id,
        productName: product.name,
        quantity: quantitySingles,
        quantityUnit,
        quantityEntered: enteredQuantity,
        singlesPerPack,
        quantitySingles,
        unitPrice: product.wholesalePrice,
        subtotal: product.wholesalePrice * quantitySingles,
      }])
    }

    setError('')
    setSelectedProduct('')
    setQuantity(1)
    setSellAs('single')
    setCustomPackSize(12)
  }

  const handleRemoveItem = (indexToRemove) => {
    setOrderItems(orderItems.filter((_, index) => index !== indexToRemove))
  }

  const buildPayload = (customer) => {
    const items = orderItems.map(({ productId, quantityUnit, quantityEntered, singlesPerPack }) => ({
      productId,
      quantityUnit,
      quantityEntered,
      singlesPerPack,
    }))
    const payload = {
      customerId: customer.id,
      status: 'pending',
      orderChannel,
      fulfillmentType,
      paymentMethod,
      paymentStatus,
      items,
    }
    if (fulfillmentType === 'delivery') {
      payload.deliveryAddress = deliveryAddress.trim()
      if (deliveryNotes.trim()) payload.deliveryNotes = deliveryNotes.trim()
    } else {
      payload.deliveryAddress = ''
      payload.deliveryNotes = ''
    }
    return payload
  }

  const handleSubmitOrder = async () => {
    if (!selectedCustomer || orderItems.length === 0) return
    const customer = customers.find(c => String(c.id) === String(selectedCustomer))
    if (!customer) return

    if (paymentMethod === 'credit' || paymentStatus === 'on_credit') {
      if (orderTotal > availableCredit) {
        setError(`Order total ₵${orderTotal.toFixed(2)} exceeds available credit ₵${availableCredit.toFixed(2)}.`)
        return
      }
    }

    setError('')
    setSubmitting(true)
    const payload = buildPayload(customer)
    const isEdit = Boolean(editingOrderId)
    const url = isEdit ? `${API_BASE}/orders/${editingOrderId}` : `${API_BASE}/orders`
    const method = isEdit ? 'PUT' : 'POST'

    logApi(isEdit ? 'updateOrder' : 'createOrder', url, { method })
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const text = await res.text()
      let data
      try {
        data = text ? JSON.parse(text) : {}
      } catch (parseErr) {
        logError('submitOrder JSON parse failed', { text: text?.slice(0, 200), parseErr })
        data = {}
      }

      logApiResponse(isEdit ? 'updateOrder' : 'createOrder', res, data?.data)
      if (res.ok) {
        if (isEdit) {
          setOrders(orders.map(o => (o.id === editingOrderId ? data.data : o)))
        } else {
          setOrders([data.data, ...orders])
        }
        fetchProducts()
        handleCloseModal(true)
      } else {
        setError(data?.error || `Failed to ${isEdit ? 'update' : 'create'} order (${res.status}).`)
      }
    } catch (err) {
      logError('submitOrder', err)
      setError('Network error. Please check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleOpenCreate = () => {
    resetOrderDraft()
    setCustomersError('')
    setProductsError('')
    fetchCustomers()
    fetchProducts()
    setShowModal(true)
  }

  const handleOpenEdit = (order) => {
    if (order.status !== 'pending') return
    resetOrderDraft()
    setEditingOrderId(order.id)
    setSelectedCustomer(String(order.customerId || ''))
    setOrderChannel(order.orderChannel || 'in_person')
    setFulfillmentType(order.fulfillmentType || 'pickup')
    setDeliveryAddress(order.deliveryAddress || '')
    setDeliveryNotes(order.deliveryNotes || '')
    setPaymentMethod(order.paymentMethod || 'cash')
    setPaymentStatus(order.paymentStatus || 'unpaid')
    setOrderItems((order.items || []).map(item => ({
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantitySingles || item.quantity,
      quantityUnit: item.quantityUnit || 'single',
      quantityEntered: item.quantityEntered || item.quantity,
      singlesPerPack: item.singlesPerPack || 1,
      quantitySingles: item.quantitySingles || item.quantity,
      unitPrice: item.unitPrice,
      subtotal: item.subtotal,
    })))
    setWizardStep(4)
    setCustomersError('')
    setProductsError('')
    fetchCustomers()
    fetchProducts()
    setShowModal(true)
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
        if (newStatus === 'cancelled') fetchProducts()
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

  const formatPaymentLabel = (method, status) => {
    const methodLabel = (method || 'cash').replace(/_/g, ' ')
    const statusLabel = (status || 'unpaid').replace(/_/g, ' ')
    return `${methodLabel} · ${statusLabel}`
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Orders</h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">Manage bulk wholesale orders</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleOpenCreate}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>New Order</span>
        </motion.button>
      </div>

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
                    <p className="text-sm text-slate-600">
                      Channel: <span className="font-semibold text-slate-900">{(order.orderChannel || 'in_person').replace('_', ' ')}</span>
                      <span className="mx-2">•</span>
                      Fulfillment: <span className="font-semibold text-slate-900">{order.fulfillmentType || 'pickup'}</span>
                    </p>
                    <p className="text-sm text-slate-600">
                      Payment: <span className="font-semibold text-slate-900 capitalize">{formatPaymentLabel(order.paymentMethod, order.paymentStatus)}</span>
                    </p>
                    {order.fulfillmentType === 'delivery' && order.deliveryAddress && (
                      <div className="mt-2 text-sm text-slate-600">
                        <p>
                          Address: <span className="font-semibold text-slate-900">{order.deliveryAddress}</span>
                        </p>
                        {order.deliveryNotes && (
                          <p className="mt-1">
                            Notes: <span className="font-semibold text-slate-900">{order.deliveryNotes}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col sm:items-end gap-2 shrink-0">
                    <div className="flex items-center space-x-1">
                      <DollarSign className="w-5 h-5 text-slate-400" />
                      <span className="text-xl sm:text-2xl font-bold text-slate-900">₵{Number(order.totalAmount || 0).toFixed(2)}</span>
                    </div>
                    {order.status === 'pending' && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleOpenEdit(order)}
                          className="px-3 py-2 sm:py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors min-h-[44px] sm:min-h-0 inline-flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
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
                    {(order.items || []).map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                        <div className="flex items-center space-x-2">
                          <Package className="w-4 h-4 text-slate-400" />
                          <span className="text-sm text-slate-700">{item.productName}</span>
                          <span className="text-xs text-slate-500">
                            {item.quantityEntered || item.quantity} {formatUnitLabel(item.quantityUnit, item.singlesPerPack, item.quantityEntered || item.quantity)}
                            {item.quantityUnit === 'pack' ? ` (${item.quantitySingles || item.quantity} singles)` : ''}
                          </span>
                        </div>
                        <span className="text-sm font-semibold text-slate-900">₵{Number(item.subtotal || 0).toFixed(2)}</span>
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

      <AnimatePresence>
        {showModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => handleCloseModal()}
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
                  <h2 className="text-2xl font-bold text-slate-900">
                    {editingOrderId ? 'Edit Pending Order' : 'Create New Order'}
                  </h2>
                  <button
                    onClick={() => handleCloseModal()}
                    className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <X className="w-5 h-5 text-slate-600" />
                  </button>
                </div>

                <div className="space-y-6">
                  {error && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                      <p className="text-sm text-red-700 font-medium">{error}</p>
                    </div>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-7 gap-2 text-xs font-semibold text-slate-500">
                    {WIZARD_STEPS.map(([step, label]) => (
                      <div
                        key={step}
                        className={`rounded-lg px-2 py-2 text-center ${
                          wizardStep === step ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <div>{step}</div>
                        <div className="mt-1 leading-tight">{label}</div>
                      </div>
                    ))}
                  </div>

                  {wizardStep === 1 && (
                    <div className="space-y-3">
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Select Customer</label>
                      <select
                        value={selectedCustomer}
                        onChange={(e) => setSelectedCustomer(e.target.value)}
                        className="input-field"
                        required
                      >
                        <option value="">Choose a customer...</option>
                        {customers.map(customer => (
                          <option key={customer.id} value={String(customer.id)}>{customer.businessName}</option>
                        ))}
                      </select>
                      {selectedCustomerDetails && (
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700 space-y-1">
                          <p>
                            Credit range: <span className="font-semibold">₵{Number(selectedCustomerDetails.minCreditAmount || 0).toLocaleString()} – ₵{maxCredit.toLocaleString()}</span>
                          </p>
                          <p>
                            Available credit: <span className="font-semibold">₵{availableCredit.toLocaleString()}</span>
                            {usedCredit > 0 && <span className="text-slate-500"> (₵{usedCredit.toLocaleString()} in open credit orders)</span>}
                          </p>
                          {selectedCustomerDetails.phone && (
                            <p>Phone: <span className="font-semibold">{selectedCustomerDetails.phone}</span></p>
                          )}
                        </div>
                      )}
                      {customersError && (
                        <p className="text-sm text-red-600 mt-1">{customersError}
                          <button type="button" onClick={fetchCustomers} className="ml-2 underline font-medium">Retry</button>
                        </p>
                      )}
                      {!customersError && customers.length === 0 && (
                        <p className="text-sm text-amber-600 mt-1">No customers found. Add customers first.</p>
                      )}
                    </div>
                  )}

                  {wizardStep === 2 && (
                    <div className="space-y-3">
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Order Channel</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[
                          ['in_person', 'In Person'],
                          ['online_call', 'Online / Call'],
                        ].map(([value, label]) => (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setOrderChannel(value)}
                            className={`p-4 rounded-lg border text-left font-semibold ${
                              orderChannel === value ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-700'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      {orderChannel === 'online_call' && (
                        <div className="p-4 rounded-lg border border-primary-100 bg-primary-50 text-sm text-primary-800 space-y-3">
                          <p className="font-semibold text-primary-900">Place or confirm this order by phone / WhatsApp</p>
                          <div className="flex flex-wrap gap-2">
                            {callHref ? (
                              <a href={callHref} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-primary-200 font-semibold text-primary-800 hover:bg-primary-100">
                                <Phone className="w-4 h-4" />
                                Call {callPhone}
                              </a>
                            ) : (
                              <p className="text-primary-800">Set VITE_ENQUIRY_PHONE or add a customer phone to enable Call.</p>
                            )}
                            {waHref ? (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-primary-200 font-semibold text-primary-800 hover:bg-primary-100"
                              >
                                <MessageCircle className="w-4 h-4" />
                                WhatsApp
                              </a>
                            ) : (
                              <p className="text-primary-800">Set VITE_WHATSAPP_PHONE or VITE_ENQUIRY_PHONE for WhatsApp.</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {wizardStep === 3 && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">Pickup or Delivery</label>
                        <p className="text-sm text-slate-500">Choose how the customer will receive this wholesale order.</p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[
                          ['pickup', 'Customer Pickup'],
                          ['delivery', 'Delivery to Customer'],
                        ].map(([value, label]) => (
                          <button
                            key={value}
                            type="button"
                            onClick={() => {
                              setFulfillmentType(value)
                              if (value === 'pickup') {
                                setDeliveryAddress('')
                                setDeliveryNotes('')
                              }
                            }}
                            className={`p-4 rounded-lg border text-left font-semibold ${
                              fulfillmentType === value ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-700'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      {fulfillmentType === 'delivery' && (
                        <div className="space-y-3 pt-1">
                          <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1">
                              Delivery address <span className="text-red-500">*</span>
                            </label>
                            <textarea
                              value={deliveryAddress}
                              onChange={(e) => setDeliveryAddress(e.target.value)}
                              className="input-field min-h-[88px] resize-y"
                              placeholder="Street, landmark, area, city..."
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1">
                              Delivery notes <span className="text-slate-400 font-normal">(optional)</span>
                            </label>
                            <textarea
                              value={deliveryNotes}
                              onChange={(e) => setDeliveryNotes(e.target.value)}
                              className="input-field min-h-[72px] resize-y"
                              placeholder="Gate code, preferred time, call on arrival..."
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {wizardStep === 4 && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Add Items</label>
                        {productsError && (
                          <p className="text-sm text-red-600 mb-2">{productsError}
                            <button type="button" onClick={fetchProducts} className="ml-2 underline font-medium">Retry</button>
                          </p>
                        )}
                        {!productsError && products.length === 0 && (
                          <p className="text-sm text-amber-600 mb-2">No products found. Add products first.</p>
                        )}
                        <div className="space-y-3">
                          <select
                            value={selectedProduct}
                            onChange={(e) => {
                              const product = products.find(p => String(p.id) === String(e.target.value))
                              setSelectedProduct(e.target.value)
                              const pack = Number(product?.singlesPerPack || 1)
                              if (product?.defaultQuantityUnit === 'pack' && pack > 1) {
                                if (pack === 12) setSellAs('dozen')
                                else if (pack === 10) setSellAs('bundle')
                                else if (pack === 6) setSellAs('half_dozen')
                                else {
                                  setSellAs('product_pack')
                                  setCustomPackSize(pack)
                                }
                              } else {
                                setSellAs('single')
                              }
                            }}
                            className="input-field"
                          >
                            <option value="">Select product...</option>
                            {products.map(product => (
                              <option key={product.id} value={String(product.id)}>
                                {product.name} - ₵{product.wholesalePrice} per single (Stock: {product.stock} singles)
                              </option>
                            ))}
                          </select>

                          <div className="flex flex-wrap gap-2">
                            {[
                              ['single', 'Singles'],
                              ['half_dozen', 'Half-dozen (6)'],
                              ['dozen', 'Dozen (12)'],
                              ['bundle', 'Bundle (10)'],
                              ['product_pack', `Product pack${selectedProductDetails && Number(selectedProductDetails.singlesPerPack) > 1 ? ` (${selectedProductDetails.singlesPerPack})` : ''}`],
                              ['custom', 'Custom bundle'],
                            ].map(([value, label]) => (
                              <button
                                key={value}
                                type="button"
                                disabled={value === 'product_pack' && (!selectedProductDetails || Number(selectedProductDetails.singlesPerPack || 1) <= 1)}
                                onClick={() => setSellAs(value)}
                                className={`px-3 py-2 text-xs font-semibold rounded-lg border ${
                                  sellAs === value
                                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                                    : 'border-slate-200 text-slate-700'
                                } disabled:opacity-40`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>

                          {sellAs === 'custom' && (
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">Singles per bundle</label>
                              <input
                                type="number"
                                min="2"
                                step="1"
                                value={customPackSize}
                                onChange={(e) => setCustomPackSize(e.target.value)}
                                className="input-field max-w-[160px]"
                              />
                            </div>
                          )}

                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={quantity}
                              onChange={(e) => setQuantity(e.target.value)}
                              className="input-field sm:max-w-[140px]"
                              placeholder="Qty"
                            />
                            <button
                              type="button"
                              onClick={handleAddItem}
                              className="btn-primary px-4 min-h-[44px]"
                            >
                              Add Item
                            </button>
                          </div>
                          {selectedProductDetails && (
                            <p className="text-xs text-slate-500">
                              Product pack size: {selectedProductDetails.singlesPerPack || 1} singles. Price is per single.
                              {sellAs !== 'single' && (() => {
                                const mapped = sellAsToUnit(sellAs, selectedProductDetails, customPackSize)
                                return ` Adding as ${formatUnitLabel(mapped.quantityUnit, mapped.singlesPerPack, 1)}.`
                              })()}
                            </p>
                          )}
                        </div>
                      </div>

                      {orderItems.length > 0 && (
                        <div className="border-t border-slate-200 pt-4">
                          <h4 className="text-sm font-semibold text-slate-700 mb-3">Cart:</h4>
                          <div className="space-y-2">
                            {orderItems.map((item, idx) => (
                              <div key={`${item.productId}-${item.quantityUnit}-${item.singlesPerPack}-${idx}`} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                                <div>
                                  <span className="text-sm font-semibold text-slate-900">{item.productName}</span>
                                  <div className="text-xs text-slate-500 mt-1">
                                    {item.quantityEntered} {formatUnitLabel(item.quantityUnit, item.singlesPerPack, item.quantityEntered)} = {item.quantitySingles} singles x ₵{Number(item.unitPrice).toFixed(2)}
                                  </div>
                                </div>
                                <div className="flex items-center space-x-3">
                                  <span className="text-sm font-bold text-slate-900">₵{Number(item.subtotal).toFixed(2)}</span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveItem(idx)}
                                    className="p-1 rounded-lg hover:bg-red-50 transition-colors"
                                  >
                                    <X className="w-4 h-4 text-red-600" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {wizardStep === 5 && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="font-bold text-slate-900">Review Order</h3>
                        <p className="text-sm text-slate-600">Customer: <span className="font-semibold">{selectedCustomerDetails?.businessName}</span></p>
                        <p className="text-sm text-slate-600">Channel: <span className="font-semibold">{orderChannel.replace('_', ' ')}</span></p>
                        <p className="text-sm text-slate-600">Fulfillment: <span className="font-semibold">{fulfillmentType === 'delivery' ? 'delivery to customer' : 'customer pickup'}</span></p>
                        {fulfillmentType === 'delivery' && (
                          <>
                            <p className="text-sm text-slate-600">Address: <span className="font-semibold">{deliveryAddress.trim()}</span></p>
                            {deliveryNotes.trim() && (
                              <p className="text-sm text-slate-600">Notes: <span className="font-semibold">{deliveryNotes.trim()}</span></p>
                            )}
                          </>
                        )}
                        {orderChannel === 'online_call' && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {callHref && (
                              <a href={callHref} className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700 underline">
                                <Phone className="w-3.5 h-3.5" /> Call
                              </a>
                            )}
                            {waHref && (
                              <a href={waHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700 underline">
                                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="space-y-2">
                        {orderItems.map((item, idx) => (
                          <div key={`${item.productId}-review-${idx}`} className="p-3 bg-slate-50 rounded-lg">
                            <div className="flex justify-between gap-3">
                              <div>
                                <p className="text-sm font-semibold text-slate-900">{item.productName}</p>
                                <p className="text-xs text-slate-500">
                                  {item.quantityEntered} {formatUnitLabel(item.quantityUnit, item.singlesPerPack, item.quantityEntered)}
                                  {item.quantityUnit === 'pack' ? ` (${item.quantitySingles} singles)` : ''}
                                </p>
                              </div>
                              <span className="text-sm font-bold text-slate-900">₵{Number(item.subtotal).toFixed(2)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                        <span className="text-lg font-semibold text-slate-700">Total:</span>
                        <span className="text-2xl font-bold text-slate-900">₵{orderTotal.toFixed(2)}</span>
                      </div>
                    </div>
                  )}

                  {wizardStep === 6 && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="font-bold text-slate-900">Payment</h3>
                        <p className="text-sm text-slate-500">How is this order being paid?</p>
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Payment method</label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {PAYMENT_METHODS.map(([value, label]) => (
                            <button
                              key={value}
                              type="button"
                              onClick={() => {
                                setPaymentMethod(value)
                                if (value === 'credit') setPaymentStatus('on_credit')
                              }}
                              className={`p-3 rounded-lg border text-sm font-semibold ${
                                paymentMethod === value ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-700'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Payment status</label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {PAYMENT_STATUSES.map(([value, label]) => (
                            <button
                              key={value}
                              type="button"
                              onClick={() => {
                                setPaymentStatus(value)
                                if (value === 'on_credit') setPaymentMethod('credit')
                              }}
                              className={`p-3 rounded-lg border text-sm font-semibold ${
                                paymentStatus === value ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-700'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                      {(paymentMethod === 'credit' || paymentStatus === 'on_credit') && (
                        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
                          Available credit for {selectedCustomerDetails?.businessName}: <span className="font-bold">₵{availableCredit.toLocaleString()}</span>
                          {' '}(max ₵{maxCredit.toLocaleString()}). Order total: <span className="font-bold">₵{orderTotal.toFixed(2)}</span>.
                        </div>
                      )}
                      <div className="pt-2 flex items-center justify-between border-t border-slate-200">
                        <span className="font-semibold text-slate-700">Order total</span>
                        <span className="text-xl font-bold text-slate-900">₵{orderTotal.toFixed(2)}</span>
                      </div>
                    </div>
                  )}

                  {wizardStep === 7 && (
                    <div className="text-center space-y-3">
                      <CheckCircle2 className="w-14 h-14 text-green-600 mx-auto" />
                      <h3 className="text-xl font-bold text-slate-900">{editingOrderId ? 'Update order' : 'Done'}</h3>
                      <p className="text-sm text-slate-600">
                        {editingOrderId ? 'Save changes' : 'Create this order'} for {selectedCustomerDetails?.businessName} with {orderItems.length} item line(s) totaling ₵{orderTotal.toFixed(2)} ({formatPaymentLabel(paymentMethod, paymentStatus)}).
                      </p>
                    </div>
                  )}

                  <div className="flex space-x-3 pt-4">
                    <button
                      type="button"
                      onClick={() => handleCloseModal()}
                      className="btn-secondary flex-1"
                    >
                      Cancel
                    </button>
                    {wizardStep > 1 && (
                      <button
                        type="button"
                        onClick={handleBackStep}
                        className="btn-secondary flex-1"
                      >
                        Back
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={wizardStep === 7 ? handleSubmitOrder : handleNextStep}
                      disabled={
                        submitting ||
                        (wizardStep === 1 && !selectedCustomer) ||
                        (wizardStep === 3 && fulfillmentType === 'delivery' && !deliveryAddress.trim()) ||
                        (wizardStep === 4 && orderItems.length === 0)
                      }
                      className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {wizardStep === 4
                        ? 'Done Adding Items'
                        : wizardStep === 5
                          ? 'Continue to Pay'
                          : wizardStep === 7
                            ? (submitting ? 'Saving...' : (editingOrderId ? 'Save Changes' : 'Done - Create Order'))
                            : 'Next'}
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
