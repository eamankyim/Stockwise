import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Search, Filter, Edit, Trash2, X, Truck } from 'lucide-react'
import { API_BASE } from '@/lib/api'

export default function Products() {
  const [productsList, setProductsList] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    stock: '',
    defaultQuantityUnit: 'single',
    singlesPerPack: '1',
    wholesalePrice: '',
    retailPrice: '',
    minOrderQty: '',
    supplierId: '',
  })

  const categories = useMemo(
    () => ['all', ...new Set(productsList.map((p) => p.category).filter(Boolean))],
    [productsList]
  )

  const getStockEntryValue = (product) => {
    const packSize = Number(product.singlesPerPack || 1)
    if (product.defaultQuantityUnit === 'pack' && packSize > 0) {
      return product.stock / packSize
    }
    return product.stock
  }

  const formatStock = (product) => {
    const packSize = Number(product.singlesPerPack || 1)
    if (product.defaultQuantityUnit === 'pack' && packSize > 1) {
      const packs = product.stock / packSize
      return `${product.stock} singles (${packs.toFixed(Number.isInteger(packs) ? 0 : 2)} packs)`
    }
    return `${product.stock} singles`
  }

  const fetchData = async () => {
    setLoading(true)
    try {
      const [productsRes, suppliersRes] = await Promise.all([
        fetch(`${API_BASE}/products`),
        fetch(`${API_BASE}/suppliers`),
      ])
      const productsData = await productsRes.json()
      const suppliersData = await suppliersRes.json()
      setProductsList(productsData?.data ?? [])
      setSuppliers(suppliersData?.data ?? [])
    } catch (e) {
      setProductsList([])
      setSuppliers([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    if (selectedCategory !== 'all' && !categories.includes(selectedCategory)) {
      setSelectedCategory('all')
    }
  }, [categories, selectedCategory])

  const filteredProducts = productsList.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const handleOpenModal = (product = null) => {
    setError('')
    if (product) {
      setEditingProduct(product)
      setFormData({
        name: product.name,
        category: product.category,
        stock: getStockEntryValue(product),
        defaultQuantityUnit: product.defaultQuantityUnit || 'single',
        singlesPerPack: product.singlesPerPack || 1,
        wholesalePrice: product.wholesalePrice,
        retailPrice: product.retailPrice,
        minOrderQty: product.minOrderQty,
        supplierId: product.supplierId,
      })
    } else {
      setEditingProduct(null)
      setFormData({
        name: '',
        category: '',
        stock: '',
        defaultQuantityUnit: 'single',
        singlesPerPack: '1',
        wholesalePrice: '',
        retailPrice: '',
        minOrderQty: '',
        supplierId: '',
      })
    }
    setShowModal(true)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setEditingProduct(null)
    setError('')
    setFormData({
      name: '',
      category: '',
      stock: '',
      defaultQuantityUnit: 'single',
      singlesPerPack: '1',
      wholesalePrice: '',
      retailPrice: '',
      minOrderQty: '',
      supplierId: '',
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    const payload = {
      name: formData.name,
      category: formData.category,
      stock: Number(formData.stock),
      defaultQuantityUnit: formData.defaultQuantityUnit,
      singlesPerPack: Number(formData.singlesPerPack || 1),
      wholesalePrice: Number(formData.wholesalePrice),
      retailPrice: Number(formData.retailPrice),
      minOrderQty: Number(formData.minOrderQty),
      supplierId: Number(formData.supplierId),
    }
    
    try {
      let res
      if (editingProduct) {
        res = await fetch(`${API_BASE}/products/${editingProduct.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      } else {
        res = await fetch(`${API_BASE}/products`, {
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
        if (editingProduct) {
          setProductsList(productsList.map(p => (p.id === editingProduct.id ? data.data : p)))
        } else {
          setProductsList([...productsList, data.data])
        }
        handleCloseModal()
      } else {
        setError(data?.error || 'Failed to save product. Please try again.')
      }
    } catch (err) {
      setError('Network error. Please check your connection and try again.')
      console.error(err)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return
    try {
      const res = await fetch(`${API_BASE}/products/${id}`, { method: 'DELETE' })
      if (res.ok) setProductsList(productsList.filter(p => p.id !== id))
    } catch (err) {
      console.error(err)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'in-stock': return 'bg-green-100 text-green-700 border-green-200'
      case 'low-stock': return 'bg-yellow-100 text-yellow-700 border-yellow-200'
      case 'out-of-stock': return 'bg-red-100 text-red-700 border-red-200'
      default: return 'bg-slate-100 text-slate-700 border-slate-200'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Products</h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">Manage your product inventory</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleOpenModal()}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>Add Product</span>
        </motion.button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <Filter className="w-5 h-5 text-slate-400 shrink-0" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="input-field w-full sm:w-auto sm:min-w-[150px]"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Products: Cards on mobile, Table on desktop */}
      {loading && (
        <div className="card p-8 text-center text-slate-500">Loading products...</div>
      )}
      {!loading && (
      <>
        {/* Mobile: Card layout */}
        <div className="md:hidden space-y-4">
          <AnimatePresence>
            {filteredProducts.map((product, index) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ delay: index * 0.05 }}
                className="card p-4"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-slate-900 truncate">{product.name}</h3>
                    <span className="text-sm text-slate-500">{product.category}</span>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${getStatusColor(product.status)}`}>
                    {product.status.replace('-', ' ')}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                  <div>
                    <span className="text-slate-500">Stock:</span>
                    <span className="font-medium ml-1">{formatStock(product)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Wholesale:</span>
                    <span className="font-semibold ml-1">₵{product.wholesalePrice.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Retail:</span>
                    <span className="ml-1">₵{product.retailPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-slate-600 truncate">{product.supplierName}</span>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => handleOpenModal(product)}
                    className="p-2.5 rounded-lg hover:bg-slate-100 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                    aria-label="Edit"
                  >
                    <Edit className="w-4 h-4 text-slate-600" />
                  </button>
                  <button
                    onClick={() => handleDelete(product.id)}
                    className="p-2.5 rounded-lg hover:bg-red-50 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                    aria-label="Delete"
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Desktop: Table layout */}
        <div className="hidden md:block card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Product</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Category</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Stock (Singles)</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Wholesale Price</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Retail Price</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Min Qty</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Supplier</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <AnimatePresence>
                  {filteredProducts.map((product, index) => (
                    <motion.tr
                      key={product.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ delay: index * 0.05 }}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{product.name}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-slate-600">{product.category}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-medium text-slate-900">{formatStock(product)}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-semibold text-slate-900">₵{product.wholesalePrice.toFixed(2)}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-slate-600">₵{product.retailPrice.toFixed(2)}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-slate-600">{product.minOrderQty}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <Truck className="w-4 h-4 text-slate-400" />
                          <span className="text-sm text-slate-600">{product.supplierName}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(product.status)}`}>
                          {product.status.replace('-', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button 
                            onClick={() => handleOpenModal(product)}
                            className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                          >
                            <Edit className="w-4 h-4 text-slate-600" />
                          </button>
                          <button 
                            onClick={() => handleDelete(product.id)}
                            className="p-2 rounded-lg hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </div>
      </>
      )}

      {/* Add/Edit Product Modal */}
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
                    {editingProduct ? 'Edit Product' : 'Add New Product'}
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
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Product Name</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="input-field"
                      placeholder="Enter product name"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Category</label>
                      <input
                        type="text"
                        required
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="input-field"
                        placeholder="e.g. Food Items, Beverages"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">
                        Stock ({formData.defaultQuantityUnit === 'pack' ? 'packs entered' : 'singles'})
                      </label>
                      <input
                        type="number"
                        required
                        min="0"
                        step="1"
                        value={formData.stock}
                        onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                        className="input-field"
                        placeholder="0"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Default Quantity Unit</label>
                      <select
                        value={formData.defaultQuantityUnit}
                        onChange={(e) => setFormData({
                          ...formData,
                          defaultQuantityUnit: e.target.value,
                          singlesPerPack: e.target.value === 'single' ? '1' : (Number(formData.singlesPerPack) > 1 ? formData.singlesPerPack : '12'),
                        })}
                        className="input-field"
                      >
                        <option value="single">Single</option>
                        <option value="pack">Pack</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Singles Per Pack</label>
                      <input
                        type="number"
                        required
                        min="1"
                        step="1"
                        value={formData.singlesPerPack}
                        onChange={(e) => setFormData({ ...formData, singlesPerPack: e.target.value })}
                        disabled={formData.defaultQuantityUnit === 'single'}
                        className="input-field disabled:bg-slate-100 disabled:text-slate-500"
                        placeholder="1"
                      />
                    </div>
                  </div>
                  {formData.defaultQuantityUnit === 'pack' && (
                    <div>
                      <p className="text-xs font-semibold text-slate-600 mb-2">Pack size presets</p>
                      <div className="flex flex-wrap gap-2">
                        {[
                          [6, 'Half-dozen'],
                          [12, 'Dozen'],
                          [10, 'Bundle (10)'],
                        ].map(([size, label]) => (
                          <button
                            key={size}
                            type="button"
                            onClick={() => setFormData({ ...formData, singlesPerPack: String(size) })}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                              Number(formData.singlesPerPack) === size
                                ? 'border-primary-500 bg-primary-50 text-primary-700'
                                : 'border-slate-200 text-slate-700'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <p className="text-xs text-slate-500 mt-2">Or enter a custom singles-per-pack above.</p>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Wholesale Price (₵)</label>
                      <input
                        type="number"
                        required
                        step="0.01"
                        min="0"
                        value={formData.wholesalePrice}
                        onChange={(e) => setFormData({ ...formData, wholesalePrice: e.target.value })}
                        className="input-field"
                        placeholder="0.00"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Retail Price (₵)</label>
                      <input
                        type="number"
                        required
                        step="0.01"
                        min="0"
                        value={formData.retailPrice}
                        onChange={(e) => setFormData({ ...formData, retailPrice: e.target.value })}
                        className="input-field"
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Min Order Qty</label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={formData.minOrderQty}
                        onChange={(e) => setFormData({ ...formData, minOrderQty: e.target.value })}
                        className="input-field"
                        placeholder="1"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Supplier</label>
                      <select
                        value={formData.supplierId}
                        onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                        className="input-field"
                        required
                      >
                        <option value="">Select supplier...</option>
                        {suppliers.map(supplier => (
                          <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                        ))}
                      </select>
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
                      {editingProduct ? 'Update' : 'Add'} Product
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
