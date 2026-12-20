# KrushiRent (कृषीभाडे) 🚜🌾

> **Hyperlocal Agricultural Equipment Rental & Discovery Platform for Maharashtra Farmers**  
> Tailored specifically for rural usability in Satara District (Karad, Koregaon, Phaltan, Wai, Satara, etc.), supporting Marathi, Hindi, and English with offline-first UX, zero-overhead direct farmer-supplier connections, and intelligent Excel/PDF ingestion.

---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Features](#2-features)
3. [Architecture](#3-architecture)
4. [Tech Stack](#4-tech-stack)
5. [Folder Structure](#5-folder-structure)
6. [Environment Variables](#6-environment-variables)
7. [MongoDB Setup & Indexes](#7-mongodb-setup--indexes)
8. [Local Development Guide](#8-local-development-guide)
9. [Admin Setup & Authentication](#9-admin-setup--authentication)
10. [Excel Import Format & Bulk Ingestion](#10-excel-import-format--bulk-ingestion)
11. [PDF Import (OCR / Text Parsing)](#11-pdf-import-ocr--text-parsing)
12. [Production Deployment & Containerization](#12-production-deployment--containerization)
13. [API Documentation](#13-api-documentation)
14. [Future Roadmap](#14-future-roadmap)

---

## 1. Project Overview

KrushiRent is a high-performance, accessible agricultural equipment marketplace engineered to solve farm mechanization bottlenecks for smallholder farmers. In regions like Satara, Maharashtra, small and marginal farmers often cannot afford heavy capital expenditure for tractors, harvesters, rotavators, and laser land levelers. Concurrently, local equipment owners and custom hiring centers (CHCs) operate with sub-optimal equipment utilization.

KrushiRent bridges this gap by providing:
- **Instant Discovery**: Farmers can locate nearby equipment with or without GPS in under 5 seconds.
- **Zero Intermediary Overhead**: Instant 1-tap **Direct Phone Call** and **WhatsApp** routing with pre-populated regional Marathi/Hindi messages.
- **Farmer-First Accessibility**: 44px+ touch targets, Marathi/Hindi native translations, high-contrast visual tokens, and voice-assisted search.
- **Admin & Supplier Ingestion**: Automated ingestion of supplier inventories via Excel/CSV spreadsheets and unformatted PDF contact rosters.

---

## 2. Features

### Farmer & Public Features
- **Trilingual Localization (`mr`, `hi`, `en`)**: Instant real-time UI switching with complete native translations, numbers, currency (`₹`), and phonetic transliteration.
- **Hyperlocal Geolocation**:
  - Browser HTML5 GPS location matching using MongoDB `$nearSphere` 2dsphere indexes.
  - Manual taluka and village selection fallback (11 Talukas of Satara pre-populated with coordinates).
- **Intelligent Semantic Search**:
  - Handles vernacular queries (e.g., *"मला ट्रॅक्टर पाहिजे"*, *"ट्रैक्टर"*, *"tractor rotavator"*).
  - Normalizes stop-words across Marathi, Hindi, and English.
  - Multi-attribute filtering (category, price range, availability, rating).
- **Direct 1-Tap Supplier Connection**:
  - `tel:` links for instant dialer access on mobile devices.
  - `whatsapp:` API deep links pre-filled with equipment details and polite introductory greetings in the active language.
  - Asynchronous background logging (`/api/v1/contact/log`) to track farmer engagement without blocking client interactions.
- **Unmet Equipment Requests**:
  - When equipment is unavailable, farmers can submit a simplified request form (`name`, `phone`, `village`, `equipmentNeeded`, `neededDate`).
  - Automatically notifies admins to broker or onboard new suppliers.
- **Offline & Slow Network Resilience**:
  - Aggressive TanStack Query caching (`staleTime: 5m`, `gcTime: 30m`).
  - Skeleton loaders preventing Layout Shift (CLS score < 0.05).
  - Low-bandwidth image optimization with WebP format and fallback placeholders.

### Administrator Features
- **Secure JWT Authentication**:
  - HTTP-only token architecture, bcrypt password hashing (12 rounds).
  - Role-based route guards (`AdminGuard`).
- **Real-Time Operations Dashboard**:
  - Live metric counters (total equipment, active suppliers, daily contact logs, pending requests).
  - Geographical distribution charts by Taluka and most sought-after machinery.
- **Supplier & Equipment Catalog Management**:
  - Full CRUD operations with modal workflows.
  - Cloudinary asset integration with client and backend size/format validation.
- **Automated Excel & CSV Ingestion**:
  - Multi-sheet workbook parsing with phonetic Marathi header matching.
  - Deduplication engine matching suppliers by phone number and machinery names.
  - Interactive validation preview table highlighting missing fields before committing.
- **Intelligent PDF Ingestion**:
  - Extracts text blocks, supplier phone numbers, rates, and equipment types from raw government/panchayat equipment lists.
- **Request Resolution Center**:
  - Real-time status tracker (`pending` → `contacted` → `fulfilled` → `cancelled`).

---

## 3. Architecture

KrushiRent follows a decoupled, three-tier micro-modular architecture designed for scalability, zero cold-starts, and rock-solid reliability.

```
┌─────────────────────────────────────────────────────────────┐
│                      Client Layer                           │
│  React 19 + TypeScript + Vite + Tailwind CSS 4 + i18next    │
│  • Route Code-Splitting  • TanStack Query  • Responsive UI  │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTPS / JSON REST API
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                      Server Layer                           │
│  Node.js + Express 5 (ESM) + TypeScript + Zod + Helmet      │
│  • Rate Limiting (express-rate-limit)                       │
│  • Security Headers (Helmet CSP, CORS strict origins)       │
│  • JWT Auth & RBAC Middleware                               │
│  • Multer + Cloudinary Stream Uploads                       │
│  • Excel (xlsx) & PDF (pdf-parse) Ingestion Pipelines       │
└──────────────────────────────┬──────────────────────────────┘
                               │ Mongoose ODM
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                      Database Layer                         │
│  MongoDB 7.0+                                               │
│  • 2dsphere Geospatial Indexes (Locations, Equipment)      │
│  • Compound Text & Compound Sorting Indexes                 │
│  • Lean Read Projections & Aggregation Pipelines            │
└─────────────────────────────────────────────────────────────┘
```

---

## 4. Tech Stack

### Frontend
- **Framework**: React 19 (`react`, `react-dom`)
- **Build Tool**: Vite 8.2 (ESM, Rollup/Rolldown, Fast Refresh)
- **Language**: TypeScript 5.x
- **Routing**: React Router DOM v7 (Data Router, Code Splitting with `lazy`)
- **State Management & Caching**: TanStack React Query v5
- **Styling**: Tailwind CSS v4, PostCSS, Lucide Icons
- **Internationalization**: `i18next`, `react-i18next`, `i18next-browser-languagedetector`
- **Forms & Validation**: `react-hook-form`, `@hookform/resolvers`, `zod`
- **Notifications**: `react-hot-toast`
- **Linter**: Oxlint (High-speed Rust-based linter)

### Backend
- **Runtime**: Node.js >= 20.0.0 (Native ESM)
- **Framework**: Express 5.2
- **Database Engine**: MongoDB with Mongoose 9.9
- **Validation**: Zod 4.4 schemas with Express middleware
- **Authentication**: `jsonwebtoken` (JWT), `bcryptjs`
- **File Parsing**: `xlsx` (Excel/CSV), `pdf-parse` (PDF extraction)
- **Uploads & Media**: `multer`, `cloudinary`, `streamifier`
- **Security & Utilities**: `helmet`, `cors`, `compression`, `express-rate-limit`, `morgan`, `slugify`
- **Developer Experience**: `tsx` (TypeScript execution & watch), `tsc`

---

## 5. Folder Structure

```
KrushiRent/
├── client/                     # Frontend Application
│   ├── public/                 # Static public assets (favicons, SVG sprites)
│   ├── src/
│   │   ├── assets/             # Bundled images and vectors
│   │   ├── components/         # Modular UI Components
│   │   │   ├── admin/          # Admin modals, data tables, confirm dialogs
│   │   │   ├── auth/           # Route guards (AdminGuard)
│   │   │   ├── layout/         # Header, Footer, AdminSidebar, Layout wrappers
│   │   │   └── ui/             # Atomic components (Buttons, Badges, SearchBar, Cards)
│   │   ├── hooks/              # Custom hooks (useGeolocation, useUserLocation, etc.)
│   │   ├── i18n/               # Internationalization config and locale dictionaries
│   │   │   └── locales/        # en.json, mr.json, hi.json
│   │   ├── lib/                # Axios instance, formatting helpers, utilities
│   │   ├── pages/              # Routed Views
│   │   │   ├── admin/          # AdminDashboard, Suppliers, Equipment, Import, Requests
│   │   │   └── public/         # HomePage, SearchPage, DetailPage, SupplierProfile
│   │   ├── router/             # Central route definitions with lazy chunking
│   │   ├── services/           # API integration clients (equipment, supplier, etc.)
│   │   ├── types/              # Frontend TypeScript contracts
│   │   ├── App.tsx             # Root React application wrapper
│   │   ├── main.tsx            # DOM bootstrap
│   │   └── index.css           # Design tokens, custom scrollbars, Tailwind styles
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── server/                     # Backend API Application
│   ├── src/
│   │   ├── config/             # Environment, Database, and Cloudinary settings
│   │   ├── controllers/        # Express HTTP controllers (10 domains)
│   │   ├── middleware/         # Auth, Role guards, Rate limiter, Error handler, Zod
│   │   ├── models/             # Mongoose schemas with 2dsphere & compound indexes
│   │   │   ├── Admin.ts
│   │   │   ├── ContactLog.ts
│   │   │   ├── Equipment.ts
│   │   │   ├── EquipmentCategory.ts
│   │   │   ├── EquipmentRequest.ts
│   │   │   ├── ImportLog.ts
│   │   │   ├── Location.ts
│   │   │   ├── SearchLog.ts
│   │   │   ├── Supplier.ts
│   │   │   └── User.ts
│   │   ├── routes/             # Express API v1 route controllers
│   │   ├── scripts/            # Database seeders (Satara geography + categories)
│   │   ├── services/           # Business logic, search parsing, Excel & PDF ingestion
│   │   ├── tests/              # 33-step automated test suite runner
│   │   ├── types/              # Backend TypeScript interfaces and express augmentations
│   │   ├── utils/              # ApiError, ApiResponse, catchAsync, JWT helpers
│   │   ├── validators/         # Zod schemas for request validation
│   │   ├── app.ts              # Express application configuration
│   │   └── index.ts            # Server entrypoint and MongoDB connection
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
│
├── .gitignore                  # Global gitignore preventing secrets and builds
└── README.md                   # Complete Documentation
```

---

## 6. Environment Variables

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env` and provide your configuration:

```ini
# Server Environment & Port
NODE_ENV=development
PORT=5001

# MongoDB Connection String
MONGODB_URI=mongodb://127.0.0.1:27017/krushirent

# JSON Web Token Configuration
JWT_ACCESS_SECRET=your_super_secret_access_key_min_32_chars_long
JWT_REFRESH_SECRET=your_super_secret_refresh_key_min_32_chars_long
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# Cloudinary Credentials (Optional for local development)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Initial Admin Seeding Credentials
ADMIN_EMAIL=admin@krushirent.com
ADMIN_PASSWORD=Admin@krushi12345
ADMIN_NAME="KrushiRent Root Admin"

# CORS Configuration
CLIENT_URL=http://localhost:5173
```

### Frontend (`client/.env`)
Copy `client/.env.example` to `client/.env`:

```ini
# Base API URL consumed by Axios
VITE_API_URL=http://localhost:5001/api/v1
```

---

## 7. MongoDB Setup & Indexes

KrushiRent leverages MongoDB 2dsphere and compound indexing for millisecond response times on rural geospatial searches.

### Key Indexes Created:
1. **Locations (`locations` collection)**:
   - `coordinates`: `2dsphere` index for fast radius queries across villages and talukas.
   - `taluka`: Index for instant dropdown lookups.
2. **Equipment (`equipment` collection)**:
   - `location.coordinates`: `2dsphere` index powering `$nearSphere` queries with maximum distance bounding (`radius` in meters).
   - Compound index: `{ isAvailable: 1, categoryId: 1, createdAt: -1 }`.
   - Text index: `{ "name.en": "text", "name.mr": "text", "name.hi": "text", description: "text", brand: "text" }`.
3. **Suppliers (`suppliers` collection)**:
   - `phone`: Unique index preventing duplicate supplier registration.
   - `location.taluka`: Indexed for taluka-level aggregation.
4. **Equipment Requests (`equipment_requests` collection)**:
   - Compound index: `{ status: 1, createdAt: -1 }`.

### Seeding Initial Data:
Run the built-in database seeder to populate all 11 Talukas of Satara district, standardized machinery categories (Tractors, Harvesters, Tillers, Sprayers, Threshers), initial suppliers, and equipment:

```bash
cd server
npm run seed
```

---

## 8. Local Development Guide

### Prerequisites
- **Node.js**: >= 20.0.0
- **npm**: >= 10.0.0
- **MongoDB**: Local MongoDB community instance running on port 27017 or a MongoDB Atlas URI.

### Step-by-Step Installation

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/your-username/KrushiRent.git
   cd KrushiRent
   ```

2. **Setup Server**:
   ```bash
   cd server
   npm install
   cp .env.example .env
   # Update MONGODB_URI and JWT keys if needed
   npm run seed      # Seeds Satara locations, categories, and admin
   npm run dev       # Starts dev server at http://localhost:5001
   ```

3. **Setup Client**:
   ```bash
   cd ../client
   npm install
   cp .env.example .env
   npm run dev       # Starts Vite dev server at http://localhost:5173
   ```

4. **Verify Application**:
   - Open [http://localhost:5173](http://localhost:5173) in your browser.
   - Access the Admin Panel at [http://localhost:5173/admin/login](http://localhost:5173/admin/login).

5. **Run Automated Test Suite**:
   ```bash
   cd server
   npm test
   ```

---

## 9. Admin Setup & Authentication

### Default Admin Credentials
When you run `npm run seed` in the `server` directory, an administrative account is provisioned:
- **Email**: `admin@krushirent.com`
- **Password**: `Admin@krushi12345` (or whatever value is set in `ADMIN_PASSWORD` in `.env`)
- **Role**: `super_admin`

### Security Guardrails:
- **Rate Limiting**: Auth endpoints are restricted to 10 requests per 15 minutes to thwart brute-force password guessing.
- **JWT Authorization**: Admin endpoints require a signed Bearer token (`Authorization: Bearer <token>`). Tokens expire after 15 minutes; refresh tokens last 7 days.
- **Client Route Protection**: `AdminGuard` verifies user tokens before rendering administrative routes; unauthenticated users are seamlessly redirected to `/admin/login`.

---

## 10. Excel Import Format & Bulk Ingestion

KrushiRent enables non-technical administrators to bulk-onboard dozens of suppliers and machines using Microsoft Excel (`.xlsx`, `.xls`) or CSV (`.csv`).

### Supported Header Columns (Multilingual Matcher)
The ingestion parser automatically recognizes English, Marathi, and transliterated headers:

| Standard Field | Accepted English Headers | Accepted Marathi Headers | Mandatory | Notes |
|---|---|---|---|---|
| **Supplier Name** | `Supplier Name`, `Owner`, `Name` | `पुरवठादाराचे नाव`, `नाव` | Yes | Full name of owner |
| **Phone** | `Phone`, `Mobile`, `Contact`, `WhatsApp` | `फोन`, `मोबाईल`, `संपर्क` | Yes | 10-digit Indian number |
| **Taluka** | `Taluka`, `Tehsil`, `Block` | `तालुका` | Yes | Must match Satara taluka |
| **Village** | `Village`, `Town`, `Location` | `गाव`, `गावचे नाव` | No | Automatically resolved |
| **Equipment Name** | `Equipment`, `Machine Name`, `Title` | `उपकरणाचे नाव`, `साधन` | Yes | e.g., Mahindra 575 DI |
| **Category** | `Category`, `Equipment Type` | `प्रवर्ग`, `प्रकार` | Yes | Tractor, Harvester, etc. |
| **Daily Rate** | `Rate Per Day`, `Day Price`, `Price/Day` | `दैनिक दर`, `दर/दिवस` | No | Numeric value in ₹ |
| **Hourly Rate** | `Rate Per Hour`, `Hour Price`, `Price/Hour`| `ताशी दर`, `दर/तास` | No | Numeric value in ₹ |
| **Condition** | `Condition`, `Status` | `स्थिती` | No | `good`, `excellent`, `fair` |

### Ingestion Pipeline Features:
1. **Pre-flight Validation**: Every row is checked against Zod schemas. Any row with an invalid phone or missing category is flagged with exact row numbers and error descriptions.
2. **Phone Deduplication**: If a supplier phone number already exists in the database, the supplier is linked rather than duplicated.
3. **Draft Preview Mode**: The admin can inspect the parsed batch, review errors in red, and click **Confirm & Import** to commit only clean records.

---

## 11. PDF Import (OCR / Text Parsing)

KrushiRent includes an intelligent unstructured text extractor (`pdf-parse`) designed to extract supplier rosters from government PDF directories, panchayat circulations, or custom hiring center listings.

### How It Works:
1. The administrator uploads a PDF file up to 10MB.
2. The server extracts the raw textual stream and normalizes line breaks and whitespace.
3. **Pattern Extractors** scan for:
   - Indian mobile number regex: `(?:(?:\+|0{0,2})91[\s-]?)?[6-9]\d{9}`.
   - Equipment keyword dictionaries in Marathi, Hindi, and English (e.g., *ट्रॅक्टर*, *मळणी यंत्र*, *rotavator*).
   - Rate patterns (e.g., `Rs. 800/hr`, `₹ 1200 per acre`).
   - Geographical references matching Satara talukas.
4. The output is formatted into the standard import preview table where the admin can edit or confirm items.

---

## 12. Production Deployment & Containerization

### Production Build Steps

1. **Build Backend**:
   ```bash
   cd server
   npm run build
   # Generates compiled JavaScript in server/dist/
   ```

2. **Build Frontend**:
   ```bash
   cd ../client
   npm run build
   # Generates optimized production bundle in client/dist/
   ```

### Docker Deployment (Docker Compose)
Create a `docker-compose.yml` in the project root:

```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:7.0
    container_name: krushirent_db
    restart: always
    environment:
      MONGO_INITDB_DATABASE: krushirent
    volumes:
      - mongo_data:/data/db
    ports:
      - "27017:27017"

  server:
    build:
      context: ./server
      dockerfile: Dockerfile
    container_name: krushirent_api
    restart: always
    environment:
      NODE_ENV: production
      PORT: 5000
      MONGODB_URI: mongodb://mongodb:27017/krushirent
      CLIENT_URL: https://krushirent.com
      JWT_ACCESS_SECRET: ${JWT_ACCESS_SECRET}
      JWT_REFRESH_SECRET: ${JWT_REFRESH_SECRET}
    ports:
      - "5000:5000"
    depends_on:
      - mongodb

  client:
    build:
      context: ./client
      dockerfile: Dockerfile
    container_name: krushirent_web
    restart: always
    ports:
      - "80:80"
    depends_on:
      - server

volumes:
  mongo_data:
```

### Production Security Checklist:
- Set `NODE_ENV=production`.
- Enable SSL/TLS termination via Nginx or Cloudflare.
- Set high-entropy secrets for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.
- Configure CORS `CLIENT_URL` strictly to your production domain.
- Cloudinary credentials must be set for persistent cloud storage of machinery photos.

---

## 13. API Documentation

Base URL: `/api/v1`

### Public Endpoints

| Method | Endpoint | Description | Query Parameters / Body |
|---|---|---|---|
| `GET` | `/equipment` | List equipment with filtering & pagination | `page`, `limit`, `category`, `taluka`, `lat`, `lng`, `radius`, `sort`, `q`, `lang` |
| `GET` | `/equipment/:id` | Get detailed equipment profile | `id` (MongoDB ObjectId) |
| `GET` | `/categories` | List all active machinery categories | — |
| `GET` | `/locations/talukas` | List all 11 Satara talukas | — |
| `GET` | `/locations/villages/:talukaId` | List villages belonging to a taluka | `talukaId` |
| `GET` | `/suppliers/:id` | View public supplier profile & active listings | `id` |
| `POST` | `/contact/log` | Log Call or WhatsApp connection event | `{ supplierId, equipmentId, contactType: "call"\|"whatsapp" }` |
| `POST` | `/equipment-requests` | Submit unmet equipment request | `{ farmerName, phone, villageName, taluka, equipmentName, neededDate }` |

### Administrative Endpoints (Requires `Bearer <JWT_TOKEN>`)

| Method | Endpoint | Description | Payload |
|---|---|---|---|
| `POST` | `/auth/admin/login` | Administrator authentication | `{ email, password }` |
| `GET` | `/admin/dashboard` | Aggregated metrics, charts & counters | — |
| `GET` | `/suppliers` | Search, filter, and paginate suppliers | `page`, `limit`, `search`, `taluka` |
| `POST` | `/suppliers` | Create a new supplier | Supplier JSON Object |
| `PUT` | `/suppliers/:id` | Update supplier details | Supplier JSON Object |
| `DELETE`| `/suppliers/:id` | Soft-delete / deactivate supplier | — |
| `POST` | `/equipment` | Create new equipment listing | Equipment JSON Object |
| `PUT` | `/equipment/:id` | Update equipment listing | Equipment JSON Object |
| `DELETE`| `/equipment/:id` | Deactivate equipment listing | — |
| `POST` | `/admin/import/upload` | Upload & parse Excel or PDF file | `multipart/form-data` (`file`) |
| `POST` | `/admin/import/confirm` | Confirm & ingest validated batch | `{ importLogId, selectedRows }` |
| `GET` | `/equipment-requests` | View all farmer requests | `page`, `limit`, `status` |
| `PATCH`| `/equipment-requests/:id/status`| Update status of farmer request | `{ status: "pending"\|"contacted"\|"fulfilled" }` |

---

## 14. Future Roadmap

- [ ] **Voice-First Marathi Search (Bhashini AI / Whisper)**: Direct speech-to-text allowing illiterate farmers to speak their requirements in native dialects.
- [ ] **SMS & WhatsApp Bot**: Allow farmers without smartphones to query equipment availability via basic SMS and WhatsApp automated bot prompts.
- [ ] **Dynamic Seasonality Forecasting**: Machine learning algorithms predicting equipment shortages during peak sowing and harvesting seasons in western Maharashtra.
- [ ] **Digital Escrow & Booking Deposit**: UPI-based token booking fee holding machinery slots with automatic refund policies.
- [ ] **PWA & Offline Service Worker**: Full progressive web app offline caching for equipment cards previously browsed in network-dead zones.

---

## License
KrushiRent is open-source software licensed under the [ISC License](LICENSE).
