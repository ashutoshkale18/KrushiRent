# KrushiRent — Complete Project Documentation

**Agricultural Equipment Rental Platform (Satara District, Maharashtra)**  
**Tech Stack:** React 19 + TypeScript + Vite + Tailwind CSS v4 | Node.js + Express 5 + MongoDB (Mongoose)  
**Repository:** https://github.com/ashutoshkale18/KrushiRent.git

---

## Table of Contents (Index)

| Section | Title | Page |
|---|---|---|
| **1** | **Executive Summary & Problem Statement** | **1** |
| **2** | **System Architecture & Tech Stack** | **2** |
| **3** | **Database Design & Geospatial Indexing** | **3** |
| **4** | **Core Modules & User Portals** | **4** |
| 4.1 | Farmer / Public Discovery Portal | 4 |
| 4.2 | Equipment Owner (Supplier) Portal | 5 |
| 4.3 | Admin & Super-Admin Control Panel | 6 |
| **5** | **Key Engineering Challenges & Solutions** | **7** |
| 5.1 | Bilingual PDF Export (Marathi/Devanagari + English) & Pagination | 7 |
| 5.2 | Bulk Excel/CSV Data Import with Bannered Headers | 8 |
| 5.3 | Browser Google Translate Breaking React DOM (`insertBefore` Crash) | 9 |
| 5.4 | Tailwind CSS v4 `@layer utilities` Override on `.input` | 9 |
| 5.5 | Dual-Token (`Admin` + `Supplier`) Routing & Silent JWT Refresh | 10 |
| 5.6 | Equipment Image Pipeline & Dimension Validation | 11 |
| 5.7 | Location Caching & Real Satara Taluka/Village Coverage | 11 |
| **6** | **Security, Anti-Spam & Privacy Architecture** | **12** |
| **7** | **API Reference Overview** | **13** |
| **8** | **Deployment & Environment Setup Guide** | **14** |
| **9** | **Testing & Verification Summary** | **15** |

---

## Page 1 — 1. Executive Summary & Problem Statement

### 1.1 Background
Small and marginal farmers in Satara district, Maharashtra frequently need agricultural machinery—tractors, rotavators, combine harvesters, power tillers, seed drills, and boom sprayers—for short seasonal windows. Purchasing heavy machinery is capital-intensive, while finding nearby, reliable rental suppliers is traditionally word-of-mouth and unorganized.

### 1.2 Solution: KrushiRent
**KrushiRent** is a full-stack, multilingual (Marathi `mr`, Hindi `hi`, English `en`) agricultural equipment rental platform that connects farmers directly with **verified** local equipment owners across all **11 talukas** of Satara district.

### 1.3 Key Capabilities
- **Geospatial & Taluka/Village Discovery**: Farmers can search by GPS radius (`5 km`–`50 km`) or select any Satara taluka and village.
- **Direct & Tracked Rental Flow**: Farmers can call/WhatsApp suppliers directly or submit tracked rental booking requests (`KR-YYYY-XXXXXX`).
- **Equipment Owner Portal**: Suppliers manage their fleet, availability, incoming bookings, and revenue analytics.
- **Admin Operations**: Super-admins and admins verify suppliers, bulk-import Excel/CSV/PDF registers, monitor search analytics, and export bilingual transaction reports (Excel, CSV, PDF).

---

## Page 2 — 2. System Architecture & Tech Stack

### 2.1 High-Level Architecture
KrushiRent follows a decoupled client-server architecture:

```
┌───────────────────────────┐         HTTPS / REST (/api/v1)         ┌───────────────────────────┐
│   React 19 + Vite SPA     │ ◄────────────────────────────────────► │  Express 5 + TypeScript   │
│   Tailwind CSS v4 + i18n  │                                        │  JWT + Zod + Multer       │
└───────────────────────────┘                                        └─────────────┬─────────────┘
                                                                                   │
                                      ┌────────────────────────────────────────────┼──────────────────────┐
                                      ▼                                            ▼                      ▼
                           ┌─────────────────────┐                    ┌─────────────────────┐  ┌──────────────────┐
                           │   MongoDB 7.x       │                    │  Cloudinary CDN     │  │ MSG91 / Twilio / │
                           │   2dsphere + Text   │                    │  (Media Storage)    │  │ Turnstile        │
                           └─────────────────────┘                    └─────────────────────┘  └──────────────────┘
```

### 2.2 Frontend Stack (`client/`)
- **Framework**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **State & Data Fetching**: TanStack React Query (`staleTime: 5m`, `refetchOnWindowFocus: false`)
- **Routing**: React Router v7 with lazy-loaded route chunks and `RouteErrorBoundary`
- **Internationalization**: `i18next` + `react-i18next` (`mr`, `hi`, `en`)

### 2.3 Backend Stack (`server/`)
- **Runtime & Framework**: Node.js (>= 20), Express 5, TypeScript
- **Database**: MongoDB with Mongoose 9
- **Validation & Security**: Zod schemas, `helmet`, `cors`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`
- **Files & Exports**: `multer`, `cloudinary`, `xlsx`, `pdfkit`

---

## Page 3 — 3. Database Design & Geospatial Indexing

### 3.1 Core Collections
| Collection | Purpose | Key Indexes |
|---|---|---|
| `locations` | 11 Satara talukas + 68 main villages | `coordinates` (`2dsphere`), `taluka` |
| `suppliers` | Equipment owners, verification & login | `phone` (unique), `location` (`2dsphere`), `verified`, `active` |
| `equipment` | Multilingual listings, pricing, booked dates | `equipment_text_search` (text), `availability + active`, `supplierId + active` |
| `equipmentcategories` | 6 core machinery categories | `slug` (unique) |
| `transactions` | Immutable booking lifecycle (`KR-YYYY-XXXXXX`) | `transactionNumber` (unique), `status`, `createdAt` |
| `equipmentrequests` | Farmer requests for unlisted equipment | `userPhone`, `status`, `createdAt` |
| `otpcodes` | Hashed 6-digit SMS OTPs | `expiresAt` (TTL auto-delete), `phone + purpose` |
| `admins` | `super_admin` and `admin` accounts | `email` (unique) |

### 3.2 Multilingual Text Search
MongoDB allows one text index per collection. `equipment` uses a weighted compound text index across `name.en`, `name.mr`, `name.hi`, `keywords`, and `brand` with `default_language: 'none'` so Devanagari words are indexed without English stemming.

---

## Page 4 — 4. Core Modules & User Portals

### 4.1 Farmer / Public Discovery Portal
- **Home & Search (`HomePage`, `SearchPage`)**:
  - Instant keyword, category, and location filtering.
  - Multi-tier ranking: Relevance → Availability → Distance (Haversine) → Verified status → Recency.
  - Condition-specific empty states (e.g., *"No verified dealer or supplier in [Region]"*, *"No [Category] available right now"*).
- **Equipment Detail & Booking (`EquipmentDetailPage`)**:
  - Image gallery, specifications, pricing, and supplier verification badge.
  - Direct Call / WhatsApp buttons (logged via `POST /contact/log`) and tracked rental request submission.
- **Farmer Rentals (`FarmerRentalsPage`)**:
  - Phone-based lookup of active, completed, and cancelled bookings with one-click cancellation for pending requests.
- **Request Unlisted Equipment (`RequestEquipmentPage`)**:
  - Protected by rate limiting, hidden honeypot field, and Cloudflare Turnstile CAPTCHA.

---

## Page 5 — 4.2 Equipment Owner (Supplier) Portal

- **Self-Registration & Login (`SupplierRegisterPage`, `SupplierLoginPage`)**:
  - Mobile number validation (rejects fake/repeated digits), optional/production-enforced SMS OTP verification, and Turnstile CAPTCHA.
  - Newly registered suppliers start as `Pending` (`verified: false`) and **cannot** appear in public search until an admin verifies them.
- **Equipment Wizard (`SupplierEquipmentWizardPage`)**:
  - 6-step guided wizard: Category → Details → Pricing → Availability → Photos → Preview.
  - **Device Photo Upload**: Validates JPEG/PNG/WebP format, `<= 5 MB` size, and natural dimensions (`>= 400×300 px`, aspect ratio `0.5–3.0`) in both the browser and backend before uploading to Cloudinary.
- **Deals, Availability & Analytics**:
  - Confirm, reject, or complete rental transactions, block booked dates, and view equipment/profile view metrics.

---

## Page 6 — 4.3 Admin & Super-Admin Control Panel

- **Dashboard & Analytics (`AdminAnalyticsPage`)**:
  - Booking funnel, status counts, top equipment, top suppliers, and top talukas.
- **Supplier & Equipment Management (`AdminPages`, `SupplierModal`, `EquipmentModal`)**:
  - Verify/suspend suppliers, manage equipment listings, and enforce `verified: true` gating on public visibility.
- **Bulk Data Import (`AdminImportPage`)**:
  - Drag-and-drop `.xlsx`, `.xls`, `.csv`, or `.pdf` upload with live preview, inline row editing, live stat recalculation, and duplicate detection.
  - Automatically assigns a matching default equipment image based on machine name/category when the spreadsheet has no image column.
- **Transactions & Exports (`AdminTransactionsPage`)**:
  - Filter by status tab, search query, date range, village, and taluka.
  - Export filtered results to **Excel (`.xlsx`)**, **CSV (`.csv` with UTF-8 BOM)**, or **PDF (`.pdf`)**.
- **Admin User Management (`AdminUsersPage`)**:
  - `SuperAdminGuard`-protected routes to create, deactivate, reactivate, or remove admin accounts while preventing removal of the last active `super_admin`.

---

## Page 7 — 5. Key Engineering Challenges & Solutions

### 5.1 Bilingual PDF Export (Marathi/Devanagari + English) & Pagination
- **Challenge**: Exported transaction PDFs rendered English text as tofu boxes (`▯▯▯`) and spilled 42 rows across 29 mostly blank pages.
- **Root Cause**:
  1. `pdfkit` only registered `NotoSansDevanagari-Regular.ttf`, which lacks Latin glyphs (`A–Z`, `a–z`).
  2. `rowY` was incremented without checking `doc.page.height - doc.page.margins.bottom`, causing overflowed cells to auto-break onto new pages individually.
- **Solution** (`server/src/services/transaction.service.ts`):
  - Registered both `NotoSans-Regular.ttf` and `NotoSansDevanagari-Regular.ttf` and built `drawMixedText()` to switch fonts per script segment.
  - Added explicit page-break checks (`currentY + rowH > pageBottom`), `doc.addPage()`, repeated table headers, and `lineBreak: false`.

---

## Page 8 — 5.2 Bulk Excel/CSV Data Import with Bannered Headers

- **Challenge**: Real-world spreadsheets often include a title banner in rows 1–2, a blank row 3, and actual column headers on row 4, plus general category names (`Tillage`, `Sowing`, `Harvesting`, `Spraying`, `Irrigation`) and `₹1,500` formatted prices.
- **Solution** (`server/src/services/import.service.ts`):
  - Updated `parseFile()` to scan the first 15 rows using `header: 1` and auto-detect the row with the most `COLUMN_MAP` matches.
  - Added `Estimated Price (INR)` and `Unavailable` (`busy`) mappings, plus `CATEGORY_SLUG_ALIASES` so general agricultural terms resolve to seeded categories.
  - Added `recomputeStats()` in `AdminPages.tsx` so inline edits/deletes update summary counts immediately.

---

## Page 9 — 5.3 Browser Google Translate Breaking React DOM & 5.4 Tailwind CSS v4 `.input` Override

### 5.3 Google Translate `NotFoundError: insertBefore`
- **Challenge**: Browser auto-translation wrapped React text nodes in `<font>` tags, crashing React reconciliation on state changes.
- **Solution**: Added `translate="no"` and `<meta name="google" content="notranslate" />` to `client/index.html` (the app already provides native `mr`/`hi`/`en` switching).

### 5.4 Tailwind CSS v4 `.input` Padding/Height Mismatch
- **Challenge**: `.input` was defined inside `@layer utilities` in `client/src/index.css`, giving it equal cascade priority with utility classes like `pl-8`, `py-0`, and `h-9`, causing icons to overlap input text.
- **Solution**: Moved `.input`, `.card`, `.btn-*`, and `.label` into `@layer components` so Tailwind utilities override component defaults cleanly.

---

## Page 10 — 5.5 Dual-Token Routing & Silent JWT Refresh

- **Challenge**:
  1. When both `kr_access_token` (admin) and `kr_supplier_token` (supplier) existed in `localStorage`, supplier requests sent the admin token and failed with `401`.
  2. Access tokens expire every `15m`, logging users out mid-session.
- **Solution** (`client/src/lib/apiClient.ts` & `server/src/services/auth.service.ts`):
  - Routed supplier API prefixes and `/supplier/*` portal pages to `kr_supplier_token` while excluding public `/supplier/:id` profile pages.
  - Added `POST /api/v1/auth/refresh` and a deduplicated `401` refresh-and-retry interceptor in `apiClient.ts`.

---

## Page 11 — 5.6 Equipment Image Pipeline & 5.7 Location Coverage

### 5.6 Equipment Images & Dimension Validation
- Generated/curated local equipment images in `client/public/images/equipment/` for all categories.
- Created `getDefaultEquipmentImage()` (`server/src/utils/defaultEquipmentImage.ts`) so bulk-imported or admin-created equipment without images automatically receives a matching machine photo.
- Created `validateImageDimensions()` (`server/src/utils/imageDimensions.ts`) to parse JPEG/PNG/WebP headers and enforce `>= 400×300 px` and aspect ratio `0.5–3.0` on both client and server.

### 5.7 Satara Taluka & Village Coverage
- Replaced placeholder villages with **68 real Satara villages** (6–7 main villages per taluka in `en`, `mr`, `hi`) across all 11 talukas, and fixed browser XHR caching on location endpoints.

---

## Page 12 — 6. Security, Anti-Spam & Privacy Architecture

| Layer | Protection Implemented | File(s) |
|---|---|---|
| **Secrets** | Fail-fast startup in `production` if JWT secrets are weak/default (`< 32` chars) | `server/src/config/index.ts` |
| **Headers & Privacy** | `helmet` + `strict-origin-when-cross-origin` referrer policy | `server/src/app.ts`, `client/index.html` |
| **NoSQL Injection** | `stripNoSqlOperators` middleware strips `$` and `.` keys on `body`/`query`/`params` | `server/src/app.ts` |
| **Rate Limiting** | `apiLimiter`, `authLimiter`, and strict `publicFormLimiter` (15/hr in prod) | `server/src/middleware/rateLimiter.ts` |
| **Bot & Spam Defense** | Cloudflare Turnstile CAPTCHA + hidden honeypot + 24h duplicate request block | `server/src/utils/captcha.ts`, `request.service.ts` |
| **Fake Supplier Guard** | `verified: true` required for public search/profiles; repeated-digit phones rejected | `equipment.service.ts`, `validators/index.ts` |
| **SMS OTP** | HMAC-hashed 6-digit OTPs with TTL, 60s cooldown, and 5-attempt lockout | `server/src/services/otp.service.ts` |
| **Upload Safety** | Strict `JPEG`/`PNG`/`WebP` MIME filter (blocks SVG) + dimension check | `server/src/routes/upload.routes.ts` |

---

## Page 13 — 7. API Reference Overview (`/api/v1`)

- **Auth**: `POST /auth/admin/login`, `POST /auth/supplier/login`, `POST /auth/customer/login`, `POST /auth/refresh`, `POST /auth/otp/send`, `POST /auth/otp/verify`
- **Public Discovery**: `GET /equipment`, `GET /equipment/:id`, `GET /suppliers/:id`, `GET /categories`, `GET /locations/talukas`, `GET /locations/villages/:talukaId`
- **Public Actions**: `POST /equipment-requests`, `POST /contact/log`, `POST /rental-deals`, `GET /transactions/my`
- **Supplier Portal**: `POST /supplier-panel/register`, `GET/PUT /supplier-panel/profile`, `CRUD /supplier-panel/equipment`, `POST /upload/supplier-image`
- **Admin Panel**: `GET /admin/analytics`, `CRUD /suppliers`, `PATCH /suppliers/:id/status`, `POST /admin/import/*`, `GET /admin/transactions`, `GET /admin/transactions/export`

---

## Page 14 — 8. Deployment & Environment Setup Guide

### 8.1 Required Production Environment Variables (`server/.env`)
```env
NODE_ENV=production
PORT=5001
MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/krushirent
JWT_ACCESS_SECRET=<64-char-hex-from-openssl-rand-hex-32>
JWT_REFRESH_SECRET=<different-64-char-hex-from-openssl-rand-hex-32>
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
CLIENT_URL=https://your-frontend-domain.com
CLOUDINARY_CLOUD_NAME=<your_cloud_name>
CLOUDINARY_API_KEY=<your_api_key>
CLOUDINARY_API_SECRET=<your_api_secret>
# Optional but recommended for production:
MSG91_AUTH_KEY=<your_msg91_key>
MSG91_TEMPLATE_ID=<your_template_id>
TURNSTILE_SECRET_KEY=<your_turnstile_secret>
```

### 8.2 Client Environment Variables (`client/.env`)
```env
VITE_API_URL=https://your-api-domain.com/api/v1
VITE_TURNSTILE_SITE_KEY=<your_turnstile_site_key>
```

### 8.3 Build & Start Commands
```zsh
# Server
cd server && npm ci && npm run build && npm start

# Client
cd client && npm ci && npm run build
```

---

## Page 15 — 9. Testing & Verification Summary

- **Server Linter (`oxlint`)**: `0` warnings, `0` errors across `86` files.
- **TypeScript & Production Builds**: `server` (`tsc --noEmit && tsc`) and `client` (`tsc -b && vite build`) both pass with exit code `0`.
- **Integration Suite (`npm test`)**: `76 / 77` passing (the single intentional difference is unverified supplier public profile lookup returning `404` instead of `200` due to verified-only public gating).
- **Verified Pipelines**:
  - Bilingual PDF export (2 pages, mixed English + Devanagari, no tofu boxes).
  - Bannered 10-row Excel import (`10 / 10` valid).
  - Silent JWT refresh & SMS OTP send/verify/assert against MongoDB.
  - Image dimension validation (`1152×864` accepted, `100×100` rejected).
