# StayCare — PG Management & Maintenance System

StayCare is a production-ready MERN-stack (MongoDB, Express.js, React.js, Node.js) PG accommodation and maintenance management platform. It provides a Student Portal for residents to report and track maintenance complaints, and a PG Management Dashboard for owners/managers to manage properties, rooms, students, complaint workflows, real-time notifications, immutable audit trails, official PDF audit reports, and WhatsApp report sharing.

---

## Key Features

### Student Portal
- **Authentication**: Cookie-based JWT authentication, student registration, login, and forgot/reset password flow.
- **Student Dashboard**: Real-time summary of Total, Pending, In Progress, and Resolved complaints plus recent activity.
- **Submit Complaint**: 8 maintenance categories, priority levels (`Low`, `Medium`, `High`, `Urgent`), auto-populated PG property, building & room number, and multi-image upload (up to 5 images).
- **My Complaints & Timeline**: Filterable complaint list, live status badges (`Submitted`, `Acknowledged`, `Assigned`, `In Progress`, `On Hold`, `Resolved`, `Closed`), assigned technician details, management remarks, and complete chronological activity timeline.

### PG Management / Owner Dashboard
- **Role-Based Access Control (RBAC)**: Management users can only access complaints, students, and rooms belonging to their authorized properties.
- **Analytics Dashboard**: 6 KPI cards, monthly complaint trend chart, category-wise breakdown chart (Recharts), average resolution time, recent complaints, and live activity feed.
- **Complaint Management**: Search by Complaint ID, student name, or room number; filter by property, status, priority, category, and date range; acknowledge, assign maintenance personnel, update statuses (automatically recording server-side work start and completion timestamps), and post remarks.
- **Student & Room Management**: Add/edit students, assign rooms, track room occupancy, activate/deactivate accounts, and manage multiple PG properties/buildings.

### Real-Time Notifications, Audit History & PDF / WhatsApp
- **Socket.IO Real-Time Notifications**: Instant notifications persisted in MongoDB and pushed live to students and property managers, with unread counter and mark-as-read controls.
- **Immutable Audit Trail**: Every complaint action records an append-only `ActivityLog` entry with action, status transition, remarks, actor, and server-generated timestamp.
- **Official PDF Audit Report (PDFKit)**: Generates a multi-section company maintenance audit report directly from MongoDB data, including branding, student/property/room details, resolution duration, management remarks, complete chronological timeline, and page numbers.
- **WhatsApp Report Sharing**: Uses the native Web Share API (attaching the actual PDF file on supported devices) and gracefully falls back on desktop browsers by downloading the PDF and opening WhatsApp with a pre-filled summary + manual attachment instructions. Ready for optional WhatsApp Business Cloud API configuration via `.env`.

---

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS v4, React Router DOM, Axios, Lucide React, Recharts, Socket.IO Client, React Hot Toast
- **Backend**: Node.js, Express.js, MongoDB, Mongoose, JWT (HTTP-only cookies + Bearer fallback), bcrypt.js, Socket.IO, Multer, PDFKit, Helmet, Express Rate Limit

---

## Project Structure

```text
staycare-pg-management/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── api/                # Axios instance
│   │   ├── components/         # Reusable UI (Layout, Timeline, Badges, Bell, Modal)
│   │   ├── context/            # AuthContext & SocketContext
│   │   ├── pages/
│   │   │   ├── auth/           # Student Login, Register, Management Login, Forgot Password
│   │   │   ├── student/        # Student Dashboard, Submit Complaint, My Complaints, Details, Profile
│   │   │   └── management/     # Management Dashboard, Complaints, Students, Properties/Rooms, Audit Reports
│   │   └── utils/              # Constants, formatting, WhatsApp share helper
│   └── .env.example
├── server/                     # Node.js + Express backend
│   ├── config/                 # MongoDB connection
│   ├── controllers/            # Route handlers
│   ├── middleware/             # Auth, RBAC, Multer upload, error handler
│   ├── models/                 # User, Property, Room, Complaint, ActivityLog, Notification
│   ├── routes/                 # REST API routes
│   ├── services/               # Audit, Notification, PDFKit, WhatsApp services
│   ├── uploads/                # Uploaded complaint images
│   ├── utils/                  # Development seed script
│   ├── .env.example
│   └── server.js
├── StayCare.postman_collection.json
└── README.md
```

---

## Local Setup & Installation

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB (running locally on `mongodb://127.0.0.1:27017` or a MongoDB Atlas URI)

### 1. Configure Environment Variables

**Backend (`server/.env`)**:
Copy `server/.env.example` to `server/.env` and update values as needed:
```bash
cp server/.env.example server/.env
```

**Frontend (`client/.env`)**:
Copy `client/.env.example` to `client/.env`:
```bash
cp client/.env.example client/.env
```

### 2. Install Dependencies

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 3. Provision Initial Management Account (Non-Destructive)

To securely create the first `management` account in your MongoDB database **without** deleting or modifying existing records:

```bash
cd server
npm run setup:manager
```

You will be prompted interactively for the manager's name, email, phone, and password (hidden input). You can also pass operator-supplied flags (and optionally link an existing property by its code):

```bash
npm run setup:manager -- --name "Your Name" --email "manager@yourdomain.com" --phone "+91 90000 00000" --password "your-strong-password" --property "SC-KRM"
```

- Refuses to run if any `management` or `admin` account already exists.
- Refuses to overwrite any existing account with the same email.
- Validates any specified property against the `Property` collection.

### 4. Seed Development Data (Destructive — Demo/Empty DB Only)

> **WARNING (Destructive):** `npm run seed` **deletes all existing records** across all collections (`User`, `Property`, `Room`, `Complaint`, `ActivityLog`, `Notification`) before inserting demo data. Do **not** run it on a database with data you want to preserve.

Ensure MongoDB is running, then run (only on a disposable dev database):
```bash
cd server
npm run seed
```
This populates sample PG properties, rooms, students, management users, complaints, activity logs, and notifications.
> **Note**: Do not run the seed script in production (`NODE_ENV=production`).

### 5. Run the Application

Open two terminals:

**Terminal 1 — Backend Server (Port 5000)**:
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend Dev Server (Port 5173)**:
```bash
cd client
npm run dev
```

Visit `http://localhost:5173` in your browser.
- Student Portal Login: `http://localhost:5173/login`
- Management Console Login: `   `

---

## API Documentation

Import `StayCare.postman_collection.json` into Postman for ready-to-use requests covering:
- **Auth**: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/profile`, `/api/auth/forgot-password`, `/api/auth/reset-password`
- **Complaints (Student)**: `POST /api/complaints`, `GET /api/complaints/my`, `GET /api/complaints/:id`
- **Management**: `GET /api/management/dashboard`, `GET /api/management/complaints`, `PATCH /api/management/complaints/:id/acknowledge`, `PATCH /api/management/complaints/:id/assign`, `PATCH /api/management/complaints/:id/status`, `POST /api/management/complaints/:id/remarks`, `GET /api/management/complaints/:id/audit`, `GET /api/management/complaints/:id/pdf`, `GET /api/management/complaints/:id/whatsapp`
- **Students & Properties**: `GET/POST/PUT /api/management/students`, `PATCH /api/management/students/:id/toggle-status`, `GET/POST/PUT /api/properties`, `GET/POST/PUT /api/properties/rooms`
- **Notifications**: `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
