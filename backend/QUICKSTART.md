# Quick Start Guide

## Installation

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Seed the database with sample data (optional):
```bash
npm run seed
```

4. Start the development server:
```bash
npm run dev
```

The API will be running at `http://localhost:3001`

## Test the API

### Health Check
```bash
curl http://localhost:3001/api/health
```

### Get All Products
```bash
curl http://localhost:3001/api/products
```

### Get Dashboard Stats
```bash
curl http://localhost:3001/api/dashboard
```

### Create a Product
```bash
curl -X POST http://localhost:3001/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Product",
    "category": "Food Items",
    "stock": 100,
    "wholesalePrice": 10.99,
    "retailPrice": 15.99,
    "minOrderQty": 5,
    "supplierId": 1
  }'
```

## API Base URL

All API endpoints are prefixed with `/api`:
- Base URL: `http://localhost:3001/api`

## Frontend Integration

Update your frontend API calls to point to:
```javascript
const API_BASE_URL = 'http://localhost:3001/api'
```

Example:
```javascript
// Fetch products
const response = await fetch(`${API_BASE_URL}/products`)
const { data } = await response.json()
```

## Next Steps

1. Update your frontend to use the API endpoints
2. Test all CRUD operations
3. Customize the API as needed
4. Consider migrating to a real database for production
