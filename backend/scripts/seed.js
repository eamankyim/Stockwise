// Seed script to initialize sample data in Supabase
const { createSupplier, createProduct, createCustomer, createOrder, getSuppliers } = require('../lib/db')

async function seed() {
  console.log('Seeding Supabase database...')

  try {
    // Create suppliers
    const supplier1 = await createSupplier({
      name: 'ABC Wholesale Co.',
      supplierCategory: 'wholesaler',
      contactPerson: 'John Smith',
      phone: '+1 (555) 123-4567',
      email: 'john@abcwholesale.com',
      address: '123 Market St, City, State 12345',
      region: 'Greater Accra',
      location: 'Accra',
      market: 'Makola',
    })
    console.log(`✓ Created supplier: ${supplier1.name}`)

    const supplier2 = await createSupplier({
      name: 'XYZ Distributors',
      supplierCategory: 'distributor',
      contactPerson: 'Jane Doe',
      phone: '+1 (555) 987-6543',
      email: 'jane@xyzdist.com',
      address: '456 Commerce Ave, City, State 12345',
      region: 'Ashanti',
      location: 'Kumasi',
      market: 'Kejetia',
    })
    console.log(`✓ Created supplier: ${supplier2.name}`)

    // Get suppliers for product creation
    const suppliers = await getSuppliers()

    // Create products
    const product1 = await createProduct({
      name: 'Rice (50kg)',
      category: 'Food Items',
      stock: 45,
      defaultQuantityUnit: 'single',
      singlesPerPack: 1,
      wholesalePrice: 25.99,
      retailPrice: 29.99,
      minOrderQty: 10,
      supplierId: supplier1.id,
      supplierName: supplier1.name,
      status: 'in-stock',
    })
    console.log(`✓ Created product: ${product1.name}`)

    const product2 = await createProduct({
      name: 'Sugar (25kg)',
      category: 'Food Items',
      stock: 12,
      defaultQuantityUnit: 'single',
      singlesPerPack: 1,
      wholesalePrice: 15.99,
      retailPrice: 18.99,
      minOrderQty: 5,
      supplierId: supplier1.id,
      supplierName: supplier1.name,
      status: 'low-stock',
    })
    console.log(`✓ Created product: ${product2.name}`)

    const product3 = await createProduct({
      name: 'Cooking Oil (20L)',
      category: 'Beverages',
      stock: 0,
      defaultQuantityUnit: 'single',
      singlesPerPack: 1,
      wholesalePrice: 35.99,
      retailPrice: 42.99,
      minOrderQty: 8,
      supplierId: supplier2.id,
      supplierName: supplier2.name,
      status: 'out-of-stock',
    })
    console.log(`✓ Created product: ${product3.name}`)

    const product4 = await createProduct({
      name: 'Flour (25kg)',
      category: 'Food Items',
      stock: 234,
      defaultQuantityUnit: 'single',
      singlesPerPack: 1,
      wholesalePrice: 12.99,
      retailPrice: 15.99,
      minOrderQty: 10,
      supplierId: supplier1.id,
      supplierName: supplier1.name,
      status: 'in-stock',
    })
    console.log(`✓ Created product: ${product4.name}`)

    const product5 = await createProduct({
      name: 'Detergent (5kg)',
      category: 'Household',
      stock: 8,
      defaultQuantityUnit: 'single',
      singlesPerPack: 1,
      wholesalePrice: 8.99,
      retailPrice: 11.99,
      minOrderQty: 12,
      supplierId: supplier2.id,
      supplierName: supplier2.name,
      status: 'low-stock',
    })
    console.log(`✓ Created product: ${product5.name}`)

    const product6 = await createProduct({
      name: 'Soap (12 pack)',
      category: 'Household',
      stock: 156,
      defaultQuantityUnit: 'pack',
      singlesPerPack: 12,
      wholesalePrice: 6.99,
      retailPrice: 9.99,
      minOrderQty: 20,
      supplierId: supplier1.id,
      supplierName: supplier1.name,
      status: 'in-stock',
    })
    console.log(`✓ Created product: ${product6.name}`)

    // Create customers
    const customer1 = await createCustomer({
      businessName: 'Retail Shop A',
      contactPerson: 'Mary Johnson',
      phone: '+1 (555) 111-2222',
      email: 'mary@retailshop.com',
      address: '789 Main St, City, State 12345',
      creditLimit: 5000,
      customerType: 'local',
      region: 'Greater Accra',
      location: 'Accra',
      market: 'Makola',
      minCreditAmount: 0,
      maxCreditAmount: 5000,
      status: 'active',
    })
    console.log(`✓ Created customer: ${customer1.businessName}`)

    const customer2 = await createCustomer({
      businessName: 'Market Store B',
      contactPerson: 'Robert Williams',
      phone: '+1 (555) 333-4444',
      email: 'robert@marketstore.com',
      address: '321 Oak Ave, City, State 12345',
      creditLimit: 10000,
      customerType: 'international',
      region: 'West Africa',
      location: 'Lome',
      market: 'Grand Marche',
      minCreditAmount: 0,
      maxCreditAmount: 10000,
      status: 'active',
    })
    console.log(`✓ Created customer: ${customer2.businessName}`)

    const customer3 = await createCustomer({
      businessName: 'Corner Shop C',
      contactPerson: 'Sarah Brown',
      phone: '+1 (555) 555-6666',
      email: 'sarah@cornershop.com',
      address: '654 Pine Rd, City, State 12345',
      creditLimit: 3000,
      customerType: 'local',
      region: 'Ashanti',
      location: 'Kumasi',
      market: 'Kejetia',
      minCreditAmount: 0,
      maxCreditAmount: 3000,
      status: 'inactive',
    })
    console.log(`✓ Created customer: ${customer3.businessName}`)

    // Create orders
    const order1 = await createOrder({
      orderNumber: 'ORD-001',
      customerId: customer1.id,
      customerName: customer1.businessName,
      date: '2026-02-01',
      status: 'completed',
      fulfillmentType: 'pickup',
      orderChannel: 'in_person',
      paymentMethod: 'cash',
      paymentStatus: 'paid',
      items: [
        { productId: product1.id, productName: product1.name, quantity: 10, quantityUnit: 'single', quantityEntered: 10, singlesPerPack: 1, quantitySingles: 10, unitPrice: 25.99, subtotal: 259.90 },
        { productId: product6.id, productName: product6.name, quantity: 24, quantityUnit: 'pack', quantityEntered: 2, singlesPerPack: 12, quantitySingles: 24, unitPrice: 6.99, subtotal: 167.76 },
      ],
      totalAmount: 427.66,
    })
    console.log(`✓ Created order: ${order1.orderNumber}`)

    const order2 = await createOrder({
      orderNumber: 'ORD-002',
      customerId: customer2.id,
      customerName: customer2.businessName,
      date: '2026-02-02',
      status: 'pending',
      fulfillmentType: 'delivery',
      orderChannel: 'online_call',
      deliveryAddress: '12 Market Street, Accra',
      deliveryNotes: 'Call on arrival',
      paymentMethod: 'mobile_money',
      paymentStatus: 'unpaid',
      items: [
        { productId: product4.id, productName: product4.name, quantity: 8, quantityUnit: 'single', quantityEntered: 8, singlesPerPack: 1, quantitySingles: 8, unitPrice: 12.99, subtotal: 103.92 },
      ],
      totalAmount: 103.92,
    })
    console.log(`✓ Created order: ${order2.orderNumber}`)

    console.log('\n✅ Database seeded successfully!')
  } catch (error) {
    console.error('❌ Error seeding database:', error)
    process.exit(1)
  }
}

seed()
