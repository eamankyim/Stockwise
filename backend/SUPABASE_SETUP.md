# Supabase Database Setup Guide

## Step 1: Create Database Tables

1. Go to your Supabase project dashboard: https://supabase.com/dashboard
2. Navigate to **SQL Editor**
3. Copy and paste the contents of `database/schema.sql`
4. Click **Run** to execute the SQL script

This will create: `suppliers`, `products`, `customers`, `orders`, `order_items`, `users`. **If you already ran schema.sql before**, run `database/users.sql` in SQL Editor to add the users table.

## Step 2: Configure Environment Variables

The Supabase URL and API key are already configured in `lib/supabase.js`, but you can override them with environment variables:

Create a `.env.local` file in the `backend` directory:

```env
SUPABASE_URL=https://qkilzvrvhornpnaojazs.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFraWx6dnJ2aG9ybnBuYW9qYXpzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAxMjQxMjUsImV4cCI6MjA4NTcwMDEyNX0.MXQtgTqyXuQwQMwnb_mb7W_ntwSFDWjcDy9SplvGURk
```

## Step 3: Install Dependencies

```bash
cd backend
npm install
```

## Step 4: Seed Sample Data (Optional)

```bash
npm run seed
```

This will populate your database with sample suppliers, products, customers, and orders.

## Step 5: Start the Server

```bash
npm run dev
```

The API will be available at `http://localhost:3005/api`

## Database Schema

### Tables Created

1. **suppliers** - Supplier information
2. **products** - Product inventory
3. **customers** - Customer information
4. **orders** - Order headers
5. **order_items** - Order line items

### Relationships

- Products → Suppliers (many-to-one)
- Orders → Customers (many-to-one)
- Order Items → Orders (many-to-one)
- Order Items → Products (many-to-one)

### Row Level Security (RLS)

RLS is enabled on all tables with permissive policies that allow all operations. For production, you should customize these policies based on your authentication requirements.

## Troubleshooting

### Error: "relation does not exist"
- Make sure you've run the SQL schema script in Supabase SQL Editor

### Error: "permission denied"
- Check that RLS policies are set correctly
- Verify your API key has the correct permissions

### Error: "invalid API key"
- Verify your `SUPABASE_URL` and `SUPABASE_ANON_KEY` are correct
- Check that the API key hasn't expired

## Architecture: Supabase as Database Only

**CRITICAL**: Supabase is used **ONLY as a PostgreSQL database**. All backend functionality is handled by the Next.js API.

### What Supabase Does (Database Only)
- ✅ Stores data in PostgreSQL tables
- ✅ Provides database queries via PostgREST API
- ✅ Handles database connections and pooling

### What Supabase Does NOT Do (Handled by Backend)
- ❌ Authentication (handled by Next.js backend with bcrypt)
- ❌ Authorization (handled by Next.js backend)
- ❌ Business logic (handled by Next.js API routes)
- ❌ API endpoints (handled by Next.js API routes)
- ❌ Validation (handled by Next.js API routes)

### Authentication Flow (Backend-only)

**Supabase is database only** – auth is handled entirely by the backend:

1. **Create account** – Frontend → Backend `/api/auth/signup` → Backend hashes password with bcrypt, stores in `users` table
2. **Sign in** – Frontend → Backend `/api/auth/login` → Backend verifies password against `users` table using bcrypt
3. **No Supabase Auth** – only the `users` table in Supabase for storage
4. **Session management** – handled by frontend (localStorage) and backend validation

### Frontend env (optional)

Create `frontend/.env` to override Supabase URL/key (uses backend values by default):

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## Next Steps

- [x] Set up authentication (Supabase Auth)
- [ ] Customize RLS policies for your use case
- [ ] Add database indexes for performance
- [ ] Set up database backups
- [ ] Configure environment-specific settings
