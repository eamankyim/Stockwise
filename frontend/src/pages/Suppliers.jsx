import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Search, Edit, Trash2, Truck, Phone, Mail, MapPin, X } from 'lucide-react'
import { API_BASE } from '@/lib/api'

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [regionFilter, setRegionFilter] = useState('')
  const [locationFilter, setLocationFilter] = useState('')
  const [marketFilter, setMarketFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState(null)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    supplierCategory: 'wholesaler',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    region: '',
    location: '',
    market: '',
  })

  const supplierCategories = ['wholesaler', 'distributor', 'manufacturer', 'broker', 'other']

  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        const res = await fetch(`${API_BASE}/suppliers`)
        const data = await res.json()
        setSuppliers(data?.data ?? [])
      } catch (e) {
        setSuppliers([])
      } finally {
        setLoading(false)
      }
    }
    fetchSuppliers()
  }, [])

  const filteredSuppliers = suppliers.filter(supplier => {
    const matchesSearch =
      supplier.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      supplier.contactPerson.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = categoryFilter === 'all' || (supplier.supplierCategory || 'wholesaler') === categoryFilter
    const matchesRegion = !regionFilter || (supplier.region || '').toLowerCase().includes(regionFilter.toLowerCase())
    const matchesLocation = !locationFilter || (supplier.location || '').toLowerCase().includes(locationFilter.toLowerCase())
    const matchesMarket = !marketFilter || (supplier.market || '').toLowerCase().includes(marketFilter.toLowerCase())
    return matchesSearch && matchesCategory && matchesRegion && matchesLocation && matchesMarket
  })

  const handleOpenModal = (supplier = null) => {
    setError('')
    if (supplier) {
      setEditingSupplier(supplier)
      setFormData({
        ...supplier,
        supplierCategory: supplier.supplierCategory || 'wholesaler',
        region: supplier.region || '',
        location: supplier.location || '',
        market: supplier.market || '',
      })
    } else {
      setEditingSupplier(null)
      setFormData({
        name: '',
        supplierCategory: 'wholesaler',
        contactPerson: '',
        phone: '',
        email: '',
        address: '',
        region: '',
        location: '',
        market: '',
      })
    }
    setShowModal(true)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setEditingSupplier(null)
    setError('')
    setFormData({
      name: '',
      supplierCategory: 'wholesaler',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
      region: '',
      location: '',
      market: '',
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    try {
      let res
      if (editingSupplier) {
        res = await fetch(`${API_BASE}/suppliers/${editingSupplier.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        })
      } else {
        res = await fetch(`${API_BASE}/suppliers`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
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
        if (editingSupplier) {
          setSuppliers(suppliers.map(s => (s.id === editingSupplier.id ? data.data : s)))
        } else {
          setSuppliers([...suppliers, data.data])
        }
        handleCloseModal()
      } else {
        setError(data?.error || 'Failed to save supplier. Please try again.')
      }
    } catch (err) {
      setError('Network error. Please check your connection and try again.')
      console.error(err)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this supplier?')) return
    try {
      const res = await fetch(`${API_BASE}/suppliers/${id}`, { method: 'DELETE' })
      if (res.ok) setSuppliers(suppliers.filter(s => s.id !== id))
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Suppliers</h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">Manage your wholesale suppliers</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleOpenModal()}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>Add Supplier</span>
        </motion.button>
      </div>

      {/* Search */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search suppliers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input-field w-full sm:w-auto sm:min-w-[180px]"
          >
            <option value="all">All Categories</option>
            {supplierCategories.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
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

      {/* Suppliers Grid */}
      {loading && (
        <div className="card p-8 text-center text-slate-500">Loading suppliers...</div>
      )}
      {!loading && (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredSuppliers.map((supplier, index) => (
            <motion.div
              key={supplier.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: index * 0.05 }}
              className="card p-6 transition-colors duration-300"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center">
                  <Truck className="w-6 h-6 text-white" />
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleOpenModal(supplier)}
                    className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <Edit className="w-4 h-4 text-slate-600" />
                  </button>
                  <button
                    onClick={() => handleDelete(supplier.id)}
                    className="p-2 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </button>
                </div>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">{supplier.name}</h3>
              <div className="mb-3 flex flex-wrap gap-2">
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-primary-100 text-primary-700">
                  {supplier.supplierCategory || 'wholesaler'}
                </span>
                {(supplier.region || supplier.location || supplier.market) && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                    {[supplier.market, supplier.location, supplier.region].filter(Boolean).join(', ')}
                  </span>
                )}
              </div>
              <div className="space-y-2 text-sm text-slate-600">
                <div className="flex items-center space-x-2">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <span>{supplier.phone}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <span className="truncate">{supplier.email}</span>
                </div>
                <div className="flex items-start space-x-2">
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5" />
                  <span>{supplier.address}</span>
                </div>
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-xs text-slate-500">Contact: </span>
                  <span className="font-semibold text-slate-700">{supplier.contactPerson}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      )}

      {!loading && filteredSuppliers.length === 0 && (
        <div className="card p-12 text-center">
          <Truck className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">No suppliers found</p>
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
                    {editingSupplier ? 'Edit Supplier' : 'Add New Supplier'}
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
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Supplier Name</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="input-field"
                      placeholder="Enter supplier name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Supplier Category</label>
                    <select
                      value={formData.supplierCategory}
                      onChange={(e) => setFormData({ ...formData, supplierCategory: e.target.value })}
                      className="input-field"
                    >
                      {supplierCategories.map(category => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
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
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Phone</label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="input-field"
                      placeholder="Enter phone number"
                    />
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
                      placeholder="Enter supplier address"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                      {editingSupplier ? 'Update' : 'Add'} Supplier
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
