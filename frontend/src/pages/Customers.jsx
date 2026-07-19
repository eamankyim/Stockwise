import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Search, Edit, Trash2, Users, Phone, Mail, MapPin, X, DollarSign, CheckCircle2, XCircle } from 'lucide-react'
import { API_BASE } from '@/lib/api'

export default function Customers() {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [customerTypeFilter, setCustomerTypeFilter] = useState('all')
  const [regionFilter, setRegionFilter] = useState('')
  const [locationFilter, setLocationFilter] = useState('')
  const [marketFilter, setMarketFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    businessName: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    customerType: 'local',
    region: '',
    location: '',
    market: '',
    minCreditAmount: '0',
    maxCreditAmount: '',
    status: 'active',
  })

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const res = await fetch(`${API_BASE}/customers`)
        const data = await res.json()
        setCustomers(data?.data ?? [])
      } catch (e) {
        setCustomers([])
      } finally {
        setLoading(false)
      }
    }
    fetchCustomers()
  }, [])

  const filteredCustomers = customers.filter(customer => {
    const matchesSearch =
      customer.businessName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.contactPerson.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || customer.status === statusFilter
    const matchesType = customerTypeFilter === 'all' || (customer.customerType || 'local') === customerTypeFilter
    const matchesRegion = !regionFilter || (customer.region || '').toLowerCase().includes(regionFilter.toLowerCase())
    const matchesLocation = !locationFilter || (customer.location || '').toLowerCase().includes(locationFilter.toLowerCase())
    const matchesMarket = !marketFilter || (customer.market || '').toLowerCase().includes(marketFilter.toLowerCase())
    return matchesSearch && matchesStatus && matchesType && matchesRegion && matchesLocation && matchesMarket
  })

  const handleOpenModal = (customer = null) => {
    setError('')
    if (customer) {
      setEditingCustomer(customer)
      setFormData({
        ...customer,
        customerType: customer.customerType || 'local',
        region: customer.region || '',
        location: customer.location || '',
        market: customer.market || '',
        minCreditAmount: customer.minCreditAmount ?? 0,
        maxCreditAmount: customer.maxCreditAmount ?? customer.creditLimit ?? '',
      })
    } else {
      setEditingCustomer(null)
      setFormData({
        businessName: '',
        contactPerson: '',
        phone: '',
        email: '',
        address: '',
        customerType: 'local',
        region: '',
        location: '',
        market: '',
        minCreditAmount: '0',
        maxCreditAmount: '',
        status: 'active',
      })
    }
    setShowModal(true)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setEditingCustomer(null)
    setError('')
    setFormData({
      businessName: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
      customerType: 'local',
      region: '',
      location: '',
      market: '',
      minCreditAmount: '0',
      maxCreditAmount: '',
      status: 'active',
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const payload = {
      ...formData,
      minCreditAmount: Number(formData.minCreditAmount || 0),
      maxCreditAmount: Number(formData.maxCreditAmount || 0),
    }
    
    try {
      let res
      if (editingCustomer) {
        res = await fetch(`${API_BASE}/customers/${editingCustomer.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      } else {
        res = await fetch(`${API_BASE}/customers`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      }
      const text = await res.text()
      let data
      try {
        data = text ? JSON.parse(text) : {}
      } catch {
        data = {}
      }
      
      if (res.ok) {
        if (editingCustomer) {
          setCustomers(customers.map(c => (c.id === editingCustomer.id ? data.data : c)))
        } else {
          setCustomers([...customers, data.data])
        }
        handleCloseModal()
      } else {
        setError(data?.error || 'Failed to save customer. Please try again.')
      }
    } catch (err) {
      setError('Network error. Please check your connection and try again.')
      console.error(err)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return
    try {
      const res = await fetch(`${API_BASE}/customers/${id}`, { method: 'DELETE' })
      if (res.ok) setCustomers(customers.filter(c => c.id !== id))
    } catch (err) {
      console.error(err)
    }
  }

  const handleToggleStatus = async (id) => {
    const customer = customers.find(c => c.id === id)
    if (!customer) return
    const newStatus = customer.status === 'active' ? 'inactive' : 'active'
    try {
      const res = await fetch(`${API_BASE}/customers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...customer, status: newStatus }),
      })
      if (res.ok) {
        const { data } = await res.json()
        setCustomers(customers.map(c => (c.id === id ? data : c)))
      }
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Customers</h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">Manage your retailer customers</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleOpenModal()}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>Add Customer</span>
        </motion.button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search customers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field w-full sm:w-auto sm:min-w-[150px]"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <select
            value={customerTypeFilter}
            onChange={(e) => setCustomerTypeFilter(e.target.value)}
            className="input-field w-full sm:w-auto sm:min-w-[170px]"
          >
            <option value="all">All Types</option>
            <option value="local">Local</option>
            <option value="international">International</option>
          </select>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 mt-4">
          <input
            type="text"
            placeholder="Filter by region..."
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="input-field"
          />
          <input
            type="text"
            placeholder="Filter by location..."
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="input-field"
          />
          <input
            type="text"
            placeholder="Filter by market..."
            value={marketFilter}
            onChange={(e) => setMarketFilter(e.target.value)}
            className="input-field"
          />
        </div>
      </div>

      {/* Customers Grid */}
      {loading && (
        <div className="card p-8 text-center text-slate-500">Loading customers...</div>
      )}
      {!loading && (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredCustomers.map((customer, index) => (
            <motion.div
              key={customer.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: index * 0.05 }}
              className="card p-6 transition-colors duration-300"
            >
                <div className="flex items-start justify-between mb-4 gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center shrink-0">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleToggleStatus(customer.id)}
                    className={`p-2 rounded-lg transition-colors ${
                      customer.status === 'active' 
                        ? 'bg-green-100 hover:bg-green-200' 
                        : 'bg-slate-100 hover:bg-slate-200'
                    }`}
                  >
                    {customer.status === 'active' ? (
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                    ) : (
                      <XCircle className="w-4 h-4 text-slate-600" />
                    )}
                  </button>
                  <button
                    onClick={() => handleOpenModal(customer)}
                    className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <Edit className="w-4 h-4 text-slate-600" />
                  </button>
                  <button
                    onClick={() => handleDelete(customer.id)}
                    className="p-2 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </button>
                </div>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">{customer.businessName}</h3>
              <div className="mb-3 flex flex-wrap gap-2">
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-primary-100 text-primary-700">
                  {(customer.customerType || 'local').replace('-', ' ')}
                </span>
                {(customer.region || customer.location || customer.market) && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                    {[customer.market, customer.location, customer.region].filter(Boolean).join(', ')}
                  </span>
                )}
              </div>
              <div className="space-y-2 text-sm text-slate-600 mb-4">
                <div className="flex items-center space-x-2">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <span>{customer.phone}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <span className="truncate">{customer.email}</span>
                </div>
                <div className="flex items-start space-x-2">
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5" />
                  <span>{customer.address}</span>
                </div>
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-xs text-slate-500">Contact: </span>
                  <span className="font-semibold text-slate-700">{customer.contactPerson}</span>
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <div>
                  <span className="text-xs text-slate-500">Min / Max Credit</span>
                  <div className="flex items-center space-x-1 mt-1">
                    <DollarSign className="w-4 h-4 text-slate-400" />
                    <span className="font-bold text-slate-900">
                      ₵{Number(customer.minCreditAmount || 0).toLocaleString()} min
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-700 mt-0.5">
                    ₵{Number(customer.maxCreditAmount ?? customer.creditLimit ?? 0).toLocaleString()} max
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  customer.status === 'active'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-slate-100 text-slate-700'
                }`}>
                  {customer.status}
                </span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      )}

      {!loading && filteredCustomers.length === 0 && (
        <div className="card p-12 text-center">
          <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">No customers found</p>
        </div>
      )}

      {/* Add/Edit Modal */}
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
                className="card max-w-md w-full p-4 sm:p-6 max-h-[90vh] overflow-y-auto mx-2 sm:mx-4"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-slate-900">
                    {editingCustomer ? 'Edit Customer' : 'Add New Customer'}
                  </h2>
                  <button
                    onClick={handleCloseModal}
                    className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <X className="w-5 h-5 text-slate-600" />
                  </button>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                  {error && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                      <p className="text-sm text-red-700 font-medium">{error}</p>
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Business Name</label>
                    <input
                      type="text"
                      required
                      value={formData.businessName}
                      onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                      className="input-field"
                      placeholder="Enter business name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Contact Person</label>
                    <input
                      type="text"
                      required
                      value={formData.contactPerson}
                      onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                      className="input-field"
                      placeholder="Enter contact person name"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Phone</label>
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="input-field"
                        placeholder="Enter phone"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Status</label>
                      <select
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        className="input-field"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Customer Type</label>
                      <select
                        value={formData.customerType}
                        onChange={(e) => setFormData({ ...formData, customerType: e.target.value })}
                        className="input-field"
                      >
                        <option value="local">Local</option>
                        <option value="international">International</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Region</label>
                      <input
                        type="text"
                        value={formData.region}
                        onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                        className="input-field"
                        placeholder="Enter region"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Location</label>
                      <input
                        type="text"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        className="input-field"
                        placeholder="Enter location"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Market</label>
                      <input
                        type="text"
                        value={formData.market}
                        onChange={(e) => setFormData({ ...formData, market: e.target.value })}
                        className="input-field"
                        placeholder="Enter market"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Email</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="input-field"
                      placeholder="Enter email address"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Address</label>
                    <textarea
                      required
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="input-field"
                      rows="3"
                      placeholder="Enter address"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Min Credit (₵)</label>
                      <input
                        type="number"
                        required
                        min="0"
                        value={formData.minCreditAmount}
                        onChange={(e) => setFormData({ ...formData, minCreditAmount: e.target.value })}
                        className="input-field"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Max Credit (₵)</label>
                      <input
                        type="number"
                        required
                        min="0"
                        value={formData.maxCreditAmount}
                        onChange={(e) => setFormData({ ...formData, maxCreditAmount: e.target.value })}
                        className="input-field"
                        placeholder="Enter max credit"
                      />
                    </div>
                  </div>
                  <div className="flex space-x-3 pt-4">
                    <button
                      type="button"
                      onClick={handleCloseModal}
                      className="btn-secondary flex-1"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-primary flex-1"
                    >
                      {editingCustomer ? 'Update' : 'Add'} Customer
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
