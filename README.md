# WorkForce Pro — Smart Workforce, Attendance, Inventory & Sales Management System

A full-stack SaaS web application built with **React + TypeScript + Tailwind CSS** on the frontend and **Node.js + Express + TypeScript** on the backend.

> **Current backend mode:** Authentication-only demo mode. MongoDB connection and database-backed API routes are disabled. The demo credentials below can sign in, but dashboard, attendance, employee, inventory, and sales data features are unavailable.
>
> **Production note:** Configure a strong `JWT_SECRET` before running the backend in production.

## Original App Features
- **Role-Based Authentication (JWT)**: Separate Admin and Employee portals with backend role-based authorization.
- **Admin Dashboard**: Live KPIs, Revenue Trend chart (7d/30d/90d), Top Selling Products, Low Stock Alerts, Recent Sales, and Recent Attendance.
- **Employee Management**: Auto-generated `EMP-0001` IDs, search, status filtering, add/edit modal, activate/deactivate.
- **Location-Based Attendance**: Configurable office GPS coordinates & geofence radius, live `navigator.geolocation` verification, and mandatory `getUserMedia` camera capture (no gallery upload).
- **Lakh-Scale Product & Inventory Management**: Indexed MongoDB queries, debounced server-side search (name, SKU, barcode), category & low-stock filters, pagination.
- **Manual Stock-In & Excel Bulk Stock-In**: Downloadable `.xlsx` template, row-by-row validation preview, batched `bulkWrite` processing, and `StockMovement` audit trail.
- **Customer Sales Management**: Atomic stock deduction on the backend, employee-wise sales attribution, and personal Employee Dashboard.
- **Employee Performance Reports**: Attendance percentage, sales count, units sold, customers served, and revenue generated.

## Demo-Only Credentials
> **Note:** These credentials are for demonstration purposes only.

- **Admin**: `admin@workforce.demo` / `Admin@123`
- **Employee 1 (Rahul)**: `rahul@workforce.demo` / `Employee@123`
- **Employee 2 (Priya)**: `priya@workforce.demo` / `Employee@123`

## Running Locally
1. **Backend**:
   ```bash
   cd backend
   npm install
   npm run dev
   ```

2. **Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
