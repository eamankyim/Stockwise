const supabase = require('./supabase')

// Helper function to convert snake_case to camelCase
const toCamelCase = (obj) => {
  if (Array.isArray(obj)) {
    return obj.map(toCamelCase)
  }
  if (obj === null || typeof obj !== 'object') {
    return obj
  }
  const camelObj = {}
  for (const key in obj) {
    const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
    camelObj[camelKey] = toCamelCase(obj[key])
  }
  return camelObj
}

// Helper function to convert camelCase to snake_case
const toSnakeCase = (obj) => {
  if (Array.isArray(obj)) {
    return obj.map(toSnakeCase)
  }
  if (obj === null || typeof obj !== 'object') {
    return obj
  }
  const snakeObj = {}
  for (const key in obj) {
    const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)
    snakeObj[snakeKey] = toSnakeCase(obj[key])
  }
  return snakeObj
}

// Products
const getProducts = async () => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return toCamelCase(data || [])
  } catch (error) {
    console.error('Error fetching products:', error)
    return []
  }
}

const getProductById = async (id) => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) throw error
    return toCamelCase(data)
  } catch (error) {
    console.error('Error fetching product:', error)
    return null
  }
}

const createProduct = async (product) => {
  try {
    const productData = toSnakeCase(product)
    const { data, error } = await supabase
      .from('products')
      .insert(productData)
      .select()
      .single()
    
    if (error) throw error
    return toCamelCase(data)
  } catch (error) {
    console.error('Error creating product:', error)
    throw error
  }
}

const updateProduct = async (id, updates) => {
  try {
    const updateData = toSnakeCase(updates)
    const { data, error } = await supabase
      .from('products')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return toCamelCase(data)
  } catch (error) {
    console.error('Error updating product:', error)
    throw error
  }
}

const deleteProduct = async (id) => {
  try {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)
    
    if (error) throw error
    return true
  } catch (error) {
    console.error('Error deleting product:', error)
    throw error
  }
}

// Customers
const getCustomers = async () => {
  try {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return toCamelCase(data || [])
  } catch (error) {
    console.error('Error fetching customers:', error)
    return []
  }
}

const getCustomerById = async (id) => {
  try {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) throw error
    return toCamelCase(data)
  } catch (error) {
    console.error('Error fetching customer:', error)
    return null
  }
}

const createCustomer = async (customer) => {
  try {
    const customerData = toSnakeCase(customer)
    const { data, error } = await supabase
      .from('customers')
      .insert(customerData)
      .select()
      .single()
    
    if (error) throw error
    return toCamelCase(data)
  } catch (error) {
    console.error('Error creating customer:', error)
    throw error
  }
}

const updateCustomer = async (id, updates) => {
  try {
    const updateData = toSnakeCase(updates)
    const { data, error } = await supabase
      .from('customers')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return toCamelCase(data)
  } catch (error) {
    console.error('Error updating customer:', error)
    throw error
  }
}

const deleteCustomer = async (id) => {
  try {
    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id)
    
    if (error) throw error
    return true
  } catch (error) {
    console.error('Error deleting customer:', error)
    throw error
  }
}

// Suppliers
const getSuppliers = async () => {
  try {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return toCamelCase(data || [])
  } catch (error) {
    console.error('Error fetching suppliers:', error)
    return []
  }
}

const getSupplierById = async (id) => {
  try {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) throw error
    return toCamelCase(data)
  } catch (error) {
    console.error('Error fetching supplier:', error)
    return null
  }
}

const createSupplier = async (supplier) => {
  try {
    const supplierData = toSnakeCase(supplier)
    const { data, error } = await supabase
      .from('suppliers')
      .insert(supplierData)
      .select()
      .single()
    
    if (error) throw error
    return toCamelCase(data)
  } catch (error) {
    console.error('Error creating supplier:', error)
    throw error
  }
}

const updateSupplier = async (id, updates) => {
  try {
    const updateData = toSnakeCase(updates)
    const { data, error } = await supabase
      .from('suppliers')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return toCamelCase(data)
  } catch (error) {
    console.error('Error updating supplier:', error)
    throw error
  }
}

const deleteSupplier = async (id) => {
  try {
    const { error } = await supabase
      .from('suppliers')
      .delete()
      .eq('id', id)
    
    if (error) throw error
    return true
  } catch (error) {
    console.error('Error deleting supplier:', error)
    throw error
  }
}

// Orders
const getOrders = async () => {
  try {
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (ordersError) throw ordersError

    // Fetch order items for each order
    const ordersWithItems = await Promise.all(
      (orders || []).map(async (order) => {
        const { data: items, error: itemsError } = await supabase
          .from('order_items')
          .select('*')
          .eq('order_id', order.id)
        
        if (itemsError) throw itemsError
        
        return {
          ...toCamelCase(order),
          items: toCamelCase(items || [])
        }
      })
    )
    
    return ordersWithItems
  } catch (error) {
    console.error('Error fetching orders:', error)
    return []
  }
}

const getOrderById = async (id) => {
  try {
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', id)
      .single()
    
    if (orderError) throw orderError

    const { data: items, error: itemsError } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', id)
    
    if (itemsError) throw itemsError
    
    return {
      ...toCamelCase(order),
      items: toCamelCase(items || [])
    }
  } catch (error) {
    console.error('Error fetching order:', error)
    return null
  }
}

const createOrder = async (order) => {
  try {
    const { items, ...orderData } = order
    const orderSnakeCase = toSnakeCase(orderData)
    
    // Create order
    const { data: newOrder, error: orderError } = await supabase
      .from('orders')
      .insert(orderSnakeCase)
      .select()
      .single()
    
    if (orderError) throw orderError

    // Create order items
    if (items && items.length > 0) {
      const itemsData = items.map(item => ({
        ...toSnakeCase(item),
        order_id: newOrder.id
      }))
      
      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(itemsData)
      
      if (itemsError) throw itemsError
    }

    // Fetch the complete order with items
    return await getOrderById(newOrder.id)
  } catch (error) {
    console.error('Error creating order:', error)
    throw error
  }
}

const updateOrder = async (id, updates) => {
  try {
    const updateData = toSnakeCase(updates)
    const { data, error } = await supabase
      .from('orders')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    
    // Return order with items
    return await getOrderById(id)
  } catch (error) {
    console.error('Error updating order:', error)
    throw error
  }
}

const deleteOrder = async (id) => {
  try {
    // Order items will be deleted automatically due to CASCADE
    const { error } = await supabase
      .from('orders')
      .delete()
      .eq('id', id)
    
    if (error) throw error
    return true
  } catch (error) {
    console.error('Error deleting order:', error)
    throw error
  }
}

// Legacy sync functions for backward compatibility (now async wrappers)
const saveProducts = async (products) => {
  // This is a legacy function - in Supabase, we don't save arrays
  // Instead, use createProduct, updateProduct, deleteProduct
  console.warn('saveProducts is deprecated. Use createProduct, updateProduct, or deleteProduct instead.')
  return true
}

const saveCustomers = async (customers) => {
  console.warn('saveCustomers is deprecated. Use createCustomer, updateCustomer, or deleteCustomer instead.')
  return true
}

const saveOrders = async (orders) => {
  console.warn('saveOrders is deprecated. Use createOrder, updateOrder, or deleteOrder instead.')
  return true
}

const saveSuppliers = async (suppliers) => {
  console.warn('saveSuppliers is deprecated. Use createSupplier, updateSupplier, or deleteSupplier instead.')
  return true
}

// Users (for auth - backend handles auth, Supabase is database only)
const getUserByEmail = async (email) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .single()
    if (error && error.code !== 'PGRST116') throw error
    return data ? toCamelCase(data) : null
  } catch (error) {
    console.error('Error fetching user:', error)
    return null
  }
}

const createUser = async (email, passwordHash, displayName = '') => {
  try {
    const { data, error } = await supabase
      .from('users')
      .insert({
        email: email.toLowerCase().trim(),
        password_hash: passwordHash,
        display_name: displayName.trim() || '',
      })
      .select()
      .single()
    if (error) throw error
    return toCamelCase(data)
  } catch (error) {
    console.error('Error creating user:', error)
    throw error
  }
}

const updateUserPassword = async (email, passwordHash) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .update({ password_hash: passwordHash })
      .eq('email', email.toLowerCase().trim())
      .select()
      .single()
    if (error) throw error
    return toCamelCase(data)
  } catch (error) {
    console.error('Error updating user password:', error)
    throw error
  }
}

module.exports = {
  // Products
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  saveProducts, // Legacy
  
  // Customers
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  saveCustomers, // Legacy
  
  // Orders
  getOrders,
  getOrderById,
  createOrder,
  updateOrder,
  deleteOrder,
  saveOrders, // Legacy
  
  // Suppliers
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  saveSuppliers, // Legacy

  // Users
  getUserByEmail,
  createUser,
  updateUserPassword,
}
