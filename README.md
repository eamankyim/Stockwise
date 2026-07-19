# StockWISE

A modern, beautiful stock management application with exceptional UX/UI design, built with React frontend and Next.js backend API.

## Project Structure

```
StockWISE/
├── frontend/          # React frontend application
│   ├── src/          # Source code
│   ├── package.json  # Frontend dependencies
│   └── ...
├── backend/          # Next.js API backend
│   ├── pages/api/    # API routes
│   ├── lib/          # Database and utilities
│   ├── database/     # Database schema
│   └── package.json  # Backend dependencies
└── README.md         # This file
```

## Features

- 🎨 **Modern UI Design** - Beautiful, responsive interface built with Tailwind CSS
- ⚡ **Fast Performance** - Built with Vite for lightning-fast development and builds
- 🎭 **Smooth Animations** - Framer Motion for delightful user interactions
- 📱 **Fully Responsive** - Works perfectly on desktop, tablet, and mobile devices
- 🎯 **Intuitive Navigation** - Clean sidebar navigation with active state indicators
- 🔍 **Search & Filter** - Powerful search and filtering capabilities
- 📊 **Dashboard** - Comprehensive overview with stats and quick actions
- 🛍️ **Product Management** - Full CRUD operations for products
- 📈 **Analytics** - Visual insights into business performance
- ⚙️ **Settings** - Comprehensive settings management
- 🗄️ **Supabase Backend** - PostgreSQL database with real-time capabilities

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- Supabase account (for database)

### Quick Start

1. **Set up the backend:**
   ```bash
   cd backend
   npm install
   # Follow instructions in backend/SUPABASE_SETUP.md to set up database
   npm run dev
   ```
   Backend runs on `http://localhost:3001`

2. **Set up the frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Frontend runs on `http://localhost:4000`

3. **Seed sample data (optional):**
   ```bash
   cd backend
   npm run seed
   ```

## Tech Stack

### Frontend
- **React 18** - Modern React with hooks
- **React Router** - Client-side routing
- **Tailwind CSS** - Utility-first CSS framework
- **Framer Motion** - Animation library
- **Lucide React** - Beautiful icon library
- **Vite** - Next-generation frontend tooling

### Backend
- **Next.js 14** - React framework for API routes
- **Supabase** - PostgreSQL database with real-time features
- **Node.js** - JavaScript runtime

## Documentation

- **App Documentation**: See `APP_DOCUMENTATION.md` for full setup, architecture, API, deployment, and troubleshooting
- **Testing Guide**: See `TESTING_GUIDE.md` for a user-friendly testing checklist and step-by-step instructions
- **Usability Testing**: See `USABILITY_TESTING.md` for how to conduct usability tests (e.g. create account, sign up, add product)
- **Frontend**: See `frontend/README.md` for frontend-specific documentation
- **Backend**: See `backend/README.md` for API documentation
- **Database Setup**: See `backend/SUPABASE_SETUP.md` for database configuration
- **Backend Summary**: See `BACKEND_SUMMARY.md` for backend overview
- **Supabase Integration**: See `SUPABASE_INTEGRATION.md` for integration details

## API Endpoints

The backend API is available at `http://localhost:3001/api`:

- `/api/products` - Product management
- `/api/customers` - Customer management
- `/api/orders` - Order management
- `/api/suppliers` - Supplier management
- `/api/dashboard` - Dashboard statistics
- `/api/reports` - Business reports
- `/api/health` - Health check

## Development

### Running Both Frontend and Backend

Open two terminal windows:

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### Building for Production

**Frontend:**
```bash
cd frontend
npm run build
```

**Backend:**
```bash
cd backend
npm run build
```

## Design Principles

- **Consistency** - Unified design language across all components
- **Accessibility** - WCAG compliant with proper contrast and keyboard navigation
- **Performance** - Optimized animations and lazy loading
- **User Experience** - Intuitive interactions and clear feedback

## License

MIT
