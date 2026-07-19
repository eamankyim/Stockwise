# StockWISE Backend API

A robust Next.js backend API for the StockWISE stock management application.

## Architecture

**Important**: This backend handles ALL business logic, authentication, validation, and API endpoints. Supabase is used **ONLY as a PostgreSQL database** for data storage.

- ✅ **Backend (Next.js)**: Authentication, validation, business logic, API routes
- ✅ **Database (Supabase)**: Data storage only - PostgreSQL tables and queries
- ❌ **Supabase is NOT used for**: Authentication, authorization, business logic, or API endpoints

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed architecture documentation.

## Features

- ✅ RESTful API endpoints for all entities
- ✅ Products CRUD operations
- ✅ Customers CRUD operations
- ✅ Orders CRUD operations with stock management
- ✅ Suppliers CRUD operations
- ✅ Dashboard statistics endpoint
- ✅ Reports generation
- ✅ CORS support for frontend integration
- ✅ JSON-based data storage (easily replaceable with database)

## API Endpoints

### Products
- `GET /api/products` - Get all products
- `POST /api/products` - Create a new product
- `GET /api/products/[id]` - Get a specific product
- `PUT /api/products/[id]` - Update a product
- `DELETE /api/products/[id]` - Delete a product

### Customers
- `GET /api/customers` - Get all customers
- `POST /api/customers` - Create a new customer
- `GET /api/customers/[id]` - Get a specific customer
- `PUT /api/customers/[id]` - Update a customer
- `DELETE /api/customers/[id]` - Delete a customer

### Orders
- `GET /api/orders` - Get all orders
- `POST /api/orders` - Create a new order (automatically updates product stock)
- `GET /api/orders/[id]` - Get a specific order
- `PUT /api/orders/[id]` - Update an order (mainly status)
- `DELETE /api/orders/[id]` - Delete an order

### Suppliers
- `GET /api/suppliers` - Get all suppliers
- `POST /api/suppliers` - Create a new supplier
- `GET /api/suppliers/[id]` - Get a specific supplier
- `PUT /api/suppliers/[id]` - Update a supplier
- `DELETE /api/suppliers/[id]` - Delete a supplier

### Dashboard
- `GET /api/dashboard` - Get dashboard statistics and recent activity

### Reports
- `GET /api/reports` - Get all reports
- `GET /api/reports?type=sales` - Get sales report
- `GET /api/reports?type=products` - Get products report
- `GET /api/reports?type=customers` - Get customers report
- `GET /api/reports?startDate=2026-01-01&endDate=2026-02-01` - Filter reports by date range

### Health Check
- `GET /api/health` - Check API health status

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn/pnpm

### Installation

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The API will be available at `http://localhost:3001`

### Production Build

```bash
npm run build
npm start
```

## Data Storage

Currently, the backend uses JSON files for data storage located in the `data/` directory. This makes it easy to:
- Test and develop without database setup
- Migrate to a real database later (PostgreSQL, MongoDB, etc.)
- Backup and restore data easily

To migrate to a database, simply replace the functions in `lib/db.js` with your database queries.

## API Response Format

All API responses follow this format:

**Success:**
```json
{
  "success": true,
  "data": { ... }
}
```

**Error:**
```json
{
  "success": false,
  "error": "Error message"
}
```

## CORS Configuration

The API is configured to accept requests from any origin. For production, update the CORS settings in `next.config.js` and `lib/middleware.js` to restrict access to your frontend domain only.

## Example API Calls

### Create a Product
```bash
curl -X POST http://localhost:3001/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Rice (50kg)",
    "category": "Food Items",
    "stock": 45,
    "wholesalePrice": 25.99,
    "retailPrice": 29.99,
    "minOrderQty": 10,
    "supplierId": 1
  }'
```

### Create an Order
```bash
curl -X POST http://localhost:3001/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": 1,
    "items": [
      {
        "productId": 1,
        "quantity": 10
      }
    ]
  }'
```

### Get Dashboard Stats
```bash
curl http://localhost:3001/api/dashboard
```

## Project Structure

```
backend/
├── pages/
│   └── api/
│       ├── products/
│       ├── customers/
│       ├── orders/
│       ├── suppliers/
│       ├── dashboard/
│       ├── reports/
│       └── health.js
├── lib/
│   ├── db.js          # Data access layer
│   └── middleware.js  # CORS and error handling
├── data/              # JSON data files (auto-generated)
├── package.json
├── next.config.js
└── README.md
```

## Next Steps

- [ ] Add authentication and authorization
- [ ] Implement rate limiting
- [ ] Add request validation middleware
- [ ] Set up database (PostgreSQL/MongoDB)
- [ ] Add logging and monitoring
- [ ] Implement pagination for list endpoints
- [ ] Add filtering and sorting options

## License

MIT
