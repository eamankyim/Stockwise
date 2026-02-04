# StockWISE Frontend

Modern React frontend for the StockWISE stock management application.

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

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- Backend API running on `http://localhost:3001`

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to `http://localhost:4000`

## Project Structure

```
frontend/
├── src/
│   ├── components/     # Reusable UI components
│   │   ├── ui/        # UI component library
│   │   └── Layout.jsx # Main layout component
│   ├── pages/         # Page components
│   │   ├── Dashboard.jsx
│   │   ├── Products.jsx
│   │   ├── Customers.jsx
│   │   ├── Orders.jsx
│   │   ├── Suppliers.jsx
│   │   ├── Reports.jsx
│   │   ├── Settings.jsx
│   │   └── Planner.jsx
│   ├── lib/           # Utility functions
│   ├── App.jsx        # Main app component with routing
│   ├── main.jsx       # Entry point
│   └── index.css      # Global styles
├── index.html         # HTML template
├── vite.config.js     # Vite configuration
├── tailwind.config.js # Tailwind CSS configuration
└── package.json       # Dependencies
```

## Tech Stack

- **React 18** - Modern React with hooks
- **React Router** - Client-side routing
- **Tailwind CSS** - Utility-first CSS framework
- **Framer Motion** - Animation library
- **Lucide React** - Beautiful icon library
- **Vite** - Next-generation frontend tooling
- **Radix UI** - Accessible component primitives

## API Integration

The frontend connects to the backend API at `http://localhost:3001/api`. Update the API base URL in your components if needed:

```javascript
const API_BASE_URL = 'http://localhost:3001/api'
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Design Principles

- **Consistency** - Unified design language across all components
- **Accessibility** - WCAG compliant with proper contrast and keyboard navigation
- **Performance** - Optimized animations and lazy loading
- **User Experience** - Intuitive interactions and clear feedback

## License

MIT
