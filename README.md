## Developer & Copyright Ownership

- **Author & Developer:** Siti Munawaroh Yusminnu Zahrah (`@munazahrah`)
- **Role:** Full-Stack Web & Mobile Developer
- **GitHub:** [github.com/munazahrah](https://github.com/munazahrah)

---

# SERSAN.DW MEDIA — Production Management System

A web-based creative production management system designed to manage media agency workflows in an integrated way. It covers everything from client design and video orders, cross-timezone *shooting* scheduling, and creative team assignments, to final output *review* and revision processes, and production reporting.

> **Portfolio Note:** This repository showcases the **Frontend (React + TypeScript)** source code as part of a software development portfolio. To protect infrastructure security and keep company and client data confidential, the **Backend (Native PHP, MySQL database schema, and `.env` configuration)** source code is kept private.

---

## Key Features

### 1. Graphic Order & Shooting Schedule Management (`ProduksiView`)
- **Graphic Orders:** Supports *Regular* and *Non-regular* categories for *Feed Video*, *Reels*, *Feed Carousel*, and *Promo Design* products.
- **Real-Time Status Tracking:** Structured status workflow (`Order` → `Dikerjakan` → `Revisi` → `Belum upload` → `Selesai`) with automatic status updates when a PIC is assigned or when a revision is submitted.
- **Client Video Link Integration:** Stores and validates URLs for raw video materials and production outputs from external storage services.
- **Cross-Timezone Shooting Schedule:** Automatic time conversion from **WIB** to **WITA**, complete with a completion marker and *reschedule* feature if an activity is postponed.

### 2. Calendar & Agenda List (`CalendarView`)
- **Monthly Calendar & Agenda List View:** Visualizes order *deadlines* and *shooting* schedules in both a monthly grid and a chronological list.
- **Quick Filters & Details:** Filtering by agenda type (*All Agendas*, *Graphic Orders*, *Shooting Schedules*) along with an activity detail modal.
- **Mobile Responsive:** Calendar grid layout and agenda cards optimized for both mobile and desktop screens.

### 3. Showcase & Revision Approval Workflow (`ShowcaseView`)
- **Production Output Gallery:** Publishes final graphic design and video outputs across multiple platforms (*Google Drive*, *Canva*, *Capcut*, *YouTube*, *Instagram*, *TikTok*, *Facebook*).
- **Integrated Revision Cycle:** Clients can submit revision notes directly on a *showcase* item (which automatically changes the order status to *Revisi*), *Approve* the final result, and allow the Administrator to confirm the final upload.

### 4. Production Reports & Recycle Bin (`ReportView` & `RecycleView`)
- **Print-Ready Reports:** Summary of order data and *shooting* schedules with print layout support (`@media print`).
- **Soft-Delete & Data Recovery:** Deleted orders, *shooting* schedules, and *showcase* items are moved to the *Recycle Bin* first so Administrators can *restore* or permanently delete them.

### 5. User Management & Session Security
- **Role-Based Access Control (RBAC):** Separates access permissions between **Administrator** (operations/creative team) and **Company User** (clients).
- **6-Month Password Cycle Policy:** Monitors company account password expiration with automatic cycle renewal or direct *reset* by the Administrator.
- **Security Protection:**
  - Automatic *logout* after **15 minutes** of inactivity (*idle timeout*) with cross-tab synchronization and a *session keep-alive ping* mechanism every 5 minutes.
  - **CSRF** token validation on every data mutation request (`POST` / `DELETE`).
  - REST API integration with **AES-256-GCM** encryption, **Bcrypt** hashing, login attempt *rate limiting*, and system **Activity Log** recording.

---

## Architecture & Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite |
| **Styling & UI** | Bootstrap 5, Tailwind CSS, Lucide React Icons |
| **Backend API** *(Private)* | PHP 8+ (Strict Types, PDO), RESTful Action Router |
| **Database** *(Private)* | MySQL / MariaDB (`utf8mb4`) |
| **Security** *(Private)* | PHP Session Hardening, CSRF Token, AES-256-GCM, Bcrypt |

---

## Frontend Directory Structure

```text
src/
├── asset/                  # Application UI visual assets
├── components/             # UI page & modal components
│   ├── CalendarView.tsx    # Responsive monthly calendar & agenda list
│   ├── DataUserModal.tsx   # Admin & Company User account management
│   ├── HistoriModal.tsx    # System activity log history
│   ├── LoginView.tsx       # User authentication page
│   ├── Navbar.tsx          # Responsive main navigation
│   ├── ProduksiView.tsx    # Graphic Order & Shooting Schedule management
│   ├── ProfileModal.tsx    # User profile & password change settings
│   ├── RecycleView.tsx     # Deleted data management (Restore / Permanent Delete)
│   ├── ReportView.tsx      # Production reports & print mode
│   └── ShowcaseView.tsx    # Final output gallery & client revision workflow
├── data/
│   └── storage.ts          # REST API communication service layer, CSRF & session management
├── utils/
│   └── helpers.ts          # Date formatting & status badge utility functions
├── App.tsx                 # Root component, global state & idle timeout monitor
├── index.css               # Custom status styles, calendar grid & print rules
├── main.tsx                # React application entry point
└── types.ts                # TypeScript data type definitions
```

> **Copyright © 2026 Siti Munawaroh Yusminnu Zahrah (`@munazahrah`). All Rights Reserved.**  
> *This codebase, UI architecture, and system workflow were originally designed and developed by Siti Munawaroh Yusminnu Zahrah. Published strictly as an intellectual property watermark and software engineering portfolio showcase. Unauthorized copying, redistribution, or commercial use without explicit written permission from the author is prohibited.*
