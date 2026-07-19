-- ============================================================================
-- StockWISE Complete Database Migration Script
-- ============================================================================
-- Run this script in Supabase SQL Editor to set up the entire database
-- This script is idempotent - safe to run multiple times
-- ============================================================================

-- ============================================================================
-- STEP 1: Create Helper Function for updated_at Timestamp
-- ============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- ============================================================================
-- STEP 2: Create All Tables
-- ============================================================================

-- Suppliers table
CREATE TABLE IF NOT EXISTS suppliers (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  supplier_category VARCHAR(50) NOT NULL DEFAULT 'wholesaler',
  contact_person VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  email VARCHAR(255) NOT NULL,
  address TEXT NOT NULL,
  region VARCHAR(100),
  location VARCHAR(255),
  market VARCHAR(255),
  religion VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0,
  default_quantity_unit VARCHAR(20) NOT NULL DEFAULT 'single' CHECK (default_quantity_unit IN ('single', 'pack')),
  singles_per_pack INTEGER NOT NULL DEFAULT 1 CHECK (singles_per_pack > 0),
  wholesale_price DECIMAL(10, 2) NOT NULL,
  retail_price DECIMAL(10, 2) NOT NULL,
  min_order_qty INTEGER NOT NULL DEFAULT 1,
  supplier_id BIGINT REFERENCES suppliers(id) ON DELETE SET NULL,
  supplier_name VARCHAR(255),
  status VARCHAR(20) NOT NULL DEFAULT 'in-stock' CHECK (status IN ('in-stock', 'low-stock', 'out-of-stock')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Customers table
CREATE TABLE IF NOT EXISTS customers (
  id BIGSERIAL PRIMARY KEY,
  business_name VARCHAR(255) NOT NULL,
  contact_person VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  email VARCHAR(255) NOT NULL,
  address TEXT NOT NULL,
  credit_limit DECIMAL(10, 2) NOT NULL DEFAULT 0,
  customer_type VARCHAR(20) NOT NULL DEFAULT 'local' CHECK (customer_type IN ('local', 'international')),
  region VARCHAR(100),
  location VARCHAR(255),
  market VARCHAR(255),
  min_credit_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  max_credit_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  order_number VARCHAR(50) UNIQUE NOT NULL,
  customer_id BIGINT REFERENCES customers(id) ON DELETE SET NULL,
  customer_name VARCHAR(255),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled')),
  fulfillment_type VARCHAR(20) NOT NULL DEFAULT 'pickup' CHECK (fulfillment_type IN ('pickup', 'delivery')),
  order_channel VARCHAR(20) NOT NULL DEFAULT 'in_person' CHECK (order_channel IN ('in_person', 'online_call')),
  delivery_address TEXT,
  delivery_notes TEXT,
  payment_method VARCHAR(30) NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'mobile_money', 'bank', 'credit', 'other')),
  payment_status VARCHAR(20) NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'partial', 'on_credit')),
  total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Order items table
CREATE TABLE IF NOT EXISTS order_items (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT REFERENCES orders(id) ON DELETE CASCADE,
  product_id BIGINT REFERENCES products(id) ON DELETE SET NULL,
  product_name VARCHAR(255) NOT NULL,
  quantity INTEGER NOT NULL,
  quantity_unit VARCHAR(20) NOT NULL DEFAULT 'single' CHECK (quantity_unit IN ('single', 'pack')),
  quantity_entered INTEGER NOT NULL DEFAULT 1,
  singles_per_pack INTEGER NOT NULL DEFAULT 1 CHECK (singles_per_pack > 0),
  quantity_singles INTEGER NOT NULL DEFAULT 1,
  unit_price DECIMAL(10, 2) NOT NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- STEP 2B: Add Wholesale/Distributor Columns to Existing Tables
-- ============================================================================

ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS supplier_category VARCHAR(50) NOT NULL DEFAULT 'wholesaler';
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS region VARCHAR(100);
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS location VARCHAR(255);
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS market VARCHAR(255);
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS religion VARCHAR(100);

ALTER TABLE products ADD COLUMN IF NOT EXISTS default_quantity_unit VARCHAR(20) NOT NULL DEFAULT 'single';
ALTER TABLE products ADD COLUMN IF NOT EXISTS singles_per_pack INTEGER NOT NULL DEFAULT 1;
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_default_quantity_unit_check;
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_singles_per_pack_check;
ALTER TABLE products ADD CONSTRAINT products_default_quantity_unit_check CHECK (default_quantity_unit IN ('single', 'pack')) NOT VALID;
ALTER TABLE products ADD CONSTRAINT products_singles_per_pack_check CHECK (singles_per_pack > 0) NOT VALID;

ALTER TABLE customers ADD COLUMN IF NOT EXISTS customer_type VARCHAR(20) NOT NULL DEFAULT 'local';
ALTER TABLE customers ADD COLUMN IF NOT EXISTS region VARCHAR(100);
ALTER TABLE customers ADD COLUMN IF NOT EXISTS location VARCHAR(255);
ALTER TABLE customers ADD COLUMN IF NOT EXISTS market VARCHAR(255);
ALTER TABLE customers ADD COLUMN IF NOT EXISTS min_credit_amount DECIMAL(10, 2) NOT NULL DEFAULT 0;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS max_credit_amount DECIMAL(10, 2) NOT NULL DEFAULT 0;
ALTER TABLE customers DROP CONSTRAINT IF EXISTS customers_customer_type_check;
ALTER TABLE customers ADD CONSTRAINT customers_customer_type_check CHECK (customer_type IN ('local', 'international')) NOT VALID;
UPDATE customers
SET min_credit_amount = 0,
    max_credit_amount = COALESCE(NULLIF(max_credit_amount, 0), credit_limit, 0)
WHERE max_credit_amount = 0 OR max_credit_amount IS NULL;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS fulfillment_type VARCHAR(20) NOT NULL DEFAULT 'pickup';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_channel VARCHAR(20) NOT NULL DEFAULT 'in_person';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_address TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_notes TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method VARCHAR(30) NOT NULL DEFAULT 'cash';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) NOT NULL DEFAULT 'unpaid';
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_fulfillment_type_check;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_order_channel_check;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_method_check;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_fulfillment_type_check CHECK (fulfillment_type IN ('pickup', 'delivery')) NOT VALID;
ALTER TABLE orders ADD CONSTRAINT orders_order_channel_check CHECK (order_channel IN ('in_person', 'online_call')) NOT VALID;
ALTER TABLE orders ADD CONSTRAINT orders_payment_method_check CHECK (payment_method IN ('cash', 'mobile_money', 'bank', 'credit', 'other')) NOT VALID;
ALTER TABLE orders ADD CONSTRAINT orders_payment_status_check CHECK (payment_status IN ('unpaid', 'paid', 'partial', 'on_credit')) NOT VALID;

ALTER TABLE order_items ADD COLUMN IF NOT EXISTS quantity_unit VARCHAR(20) NOT NULL DEFAULT 'single';
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS quantity_entered INTEGER NOT NULL DEFAULT 1;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS singles_per_pack INTEGER NOT NULL DEFAULT 1;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS quantity_singles INTEGER NOT NULL DEFAULT 1;
ALTER TABLE order_items DROP CONSTRAINT IF EXISTS order_items_quantity_unit_check;
ALTER TABLE order_items DROP CONSTRAINT IF EXISTS order_items_singles_per_pack_check;
ALTER TABLE order_items ADD CONSTRAINT order_items_quantity_unit_check CHECK (quantity_unit IN ('single', 'pack')) NOT VALID;
ALTER TABLE order_items ADD CONSTRAINT order_items_singles_per_pack_check CHECK (singles_per_pack > 0) NOT VALID;
UPDATE order_items
SET quantity_entered = COALESCE(NULLIF(quantity_entered, 1), quantity, 1),
    quantity_singles = COALESCE(NULLIF(quantity_singles, 1), quantity, 1)
WHERE quantity IS NOT NULL;

-- Users table (for authentication - backend handles auth)
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(255) DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- STEP 3: Create All Indexes for Performance
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_products_supplier_id ON products(supplier_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_default_quantity_unit ON products(default_quantity_unit);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(date);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_fulfillment_type ON orders(fulfillment_type);
CREATE INDEX IF NOT EXISTS idx_orders_order_channel ON orders(order_channel);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_method ON orders(payment_method);
CREATE INDEX IF NOT EXISTS idx_suppliers_religion ON suppliers(religion);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_customers_status ON customers(status);
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
CREATE INDEX IF NOT EXISTS idx_customers_customer_type ON customers(customer_type);
CREATE INDEX IF NOT EXISTS idx_suppliers_email ON suppliers(email);
CREATE INDEX IF NOT EXISTS idx_suppliers_supplier_category ON suppliers(supplier_category);

-- ============================================================================
-- STEP 4: Create All Triggers for Auto-updating updated_at
-- ============================================================================

-- Drop existing triggers if they exist (for re-running migration)
DROP TRIGGER IF EXISTS update_suppliers_updated_at ON suppliers;
DROP TRIGGER IF EXISTS update_products_updated_at ON products;
DROP TRIGGER IF EXISTS update_customers_updated_at ON customers;
DROP TRIGGER IF EXISTS update_orders_updated_at ON orders;
DROP TRIGGER IF EXISTS update_users_updated_at ON users;

-- Create triggers
CREATE TRIGGER update_suppliers_updated_at 
    BEFORE UPDATE ON suppliers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at 
    BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_customers_updated_at 
    BEFORE UPDATE ON customers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at 
    BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at 
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- STEP 5: Enable Row Level Security (RLS) on All Tables
-- ============================================================================

ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- STEP 6: Create RLS Policies (Allow All Operations)
-- ============================================================================

-- Drop existing policies if they exist (for re-running migration)
DROP POLICY IF EXISTS "Allow all operations on suppliers" ON suppliers;
DROP POLICY IF EXISTS "Allow all operations on products" ON products;
DROP POLICY IF EXISTS "Allow all operations on customers" ON customers;
DROP POLICY IF EXISTS "Allow all operations on orders" ON orders;
DROP POLICY IF EXISTS "Allow all operations on order_items" ON order_items;
DROP POLICY IF EXISTS "Allow all operations on users" ON users;

-- Create policies
CREATE POLICY "Allow all operations on suppliers" ON suppliers
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on products" ON products
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on customers" ON customers
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on orders" ON orders
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on order_items" ON order_items
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on users" ON users
    FOR ALL USING (true) WITH CHECK (true);

-- ============================================================================
-- STEP 7: Verify Migration Success
-- ============================================================================

-- Check tables exist
SELECT 
    'Tables Created' as check_type,
    COUNT(*) as count,
    STRING_AGG(table_name, ', ' ORDER BY table_name) as items
FROM information_schema.tables 
WHERE table_schema = 'public' 
    AND table_name IN ('suppliers', 'products', 'customers', 'orders', 'order_items', 'users')
HAVING COUNT(*) = 6;

-- Check indexes exist
SELECT 
    'Indexes Created' as check_type,
    COUNT(*) as count
FROM pg_indexes 
WHERE schemaname = 'public' 
    AND indexname LIKE 'idx_%'
    AND tablename IN ('suppliers', 'products', 'customers', 'orders', 'order_items', 'users');

-- Check triggers exist
SELECT 
    'Triggers Created' as check_type,
    COUNT(*) as count
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
WHERE c.relname IN ('suppliers', 'products', 'customers', 'orders', 'users')
    AND t.tgname LIKE 'update_%_updated_at';

-- Check RLS is enabled
SELECT 
    'RLS Enabled' as check_type,
    COUNT(*) as count
FROM pg_tables 
WHERE schemaname = 'public' 
    AND tablename IN ('suppliers', 'products', 'customers', 'orders', 'order_items', 'users')
    AND rowsecurity = true;

-- Check policies exist
SELECT 
    'Policies Created' as check_type,
    COUNT(*) as count
FROM pg_policies 
WHERE schemaname = 'public' 
    AND tablename IN ('suppliers', 'products', 'customers', 'orders', 'order_items', 'users');

-- ============================================================================
-- Migration Complete!
-- ============================================================================
-- All tables, indexes, triggers, and policies have been created.
-- Your database is now ready to use with the StockWISE backend API.
-- ============================================================================
