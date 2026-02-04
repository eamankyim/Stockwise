#!/bin/bash

# Script to push StockWISE to GitHub
# Run this script from the StockWISE directory

cd "$(dirname "$0")"

echo "Initializing git repository..."
git init

echo "Adding all files..."
git add .

echo "Making initial commit..."
git commit -m "Initial commit: StockWISE - Modern stock management system with React frontend and Next.js backend

Features:
- Full-stack stock management application
- React frontend with Vite
- Next.js backend API
- Supabase PostgreSQL database
- Authentication system
- Products, Orders, Customers, Suppliers management
- Dashboard with analytics
- Reports and exports
- Mobile responsive design
- Rate limiting and security features"

echo "Adding remote repository..."
git remote add origin git@github.com:eamankyim/Stockwise.git 2>/dev/null || git remote set-url origin git@github.com:eamankyim/Stockwise.git

echo "Setting main branch..."
git branch -M main

echo "Pushing to GitHub..."
git push -u origin main

echo "Done!"
