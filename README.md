# My College — Full-Stack College Management Website

A complete, responsive, full-stack College Management System built with **React.js + Vite**, **Node.js + Express.js**, and **PostgreSQL**.

---

## Key Features

- **Public College Website (10 Pages)**: Home (hero, animated DB-backed stats, mission, departments, faculty, notices, events, gallery, testimonials, contact CTA), About, Departments, Courses, Faculty Directory, Admissions (live online application form), Notices, Events, Gallery, and Contact.
- **Secure Role-Based Authentication**: JWT (Bearer + HTTP-only cookie), bcrypt password hashing, rate limiting on auth endpoints, protected React Router routes, and role-based API authorization (`student`, `faculty`, `admin`).
- **Student Portal (11 Pages)**: Overview dashboard with Recharts analytics, Profile (with avatar upload), Enrolled Courses, Subject-wise Attendance, Published Exam Results, Weekly Timetable, Assignments (with file/text submission), Notices, Fee Details & Payment History, Campus Connect, and Settings (password change & dark/light theme).
- **Faculty Portal (12 Views)**: Dashboard, Profile, Assigned Subjects, Student Directory (filtered to assigned classes), Daily Attendance Marking/Editing, Examination Marks Entry (locked once published), Assignment Creation & Grading, Teaching Timetable, Academic Notice Posting, Class Performance Reports, Campus Connect, and Settings.
- **Admin Console (16 Views)**: Analytics Command Center (Recharts bar/donut charts & audit logs), Full CRUD for Students (including password reset), Faculty, Departments, Courses, Subjects (with faculty assignment), Attendance Oversight, Examinations & Result Publishing, Timetable, Assignments, Fee Management (invoice creation & payment recording), Notices, Reports & Admission Application Review, Campus Connect, Admin Profile, and Settings.
- **Campus Connect (Private Messaging)**: Database-backed one-to-one messaging between registered students, faculty, and administrators with unread indicators, timestamps, contact search, and responsive mobile chat UI.
- **25 Relational PostgreSQL Tables**: Includes all 19 core tables (`users`, `student_profiles`, `faculty_profiles`, `departments`, `courses`, `subjects`, `enrollments`, `attendance`, `examinations`, `results`, `timetable`, `assignments`, `assignment_submissions`, `notices`, `fees`, `fee_payments`, `conversations`, `conversation_members`, `messages`) plus `events`, `gallery_items`, `testimonials`, `contact_inquiries`, `admission_applications`, and `activity_logs`.

---

## Prerequisites

- **Node.js** >= 18
- **PostgreSQL** >= 14 (PostgreSQL 16 works great)

---

## Setup Instructions

### 1. Create the PostgreSQL Database

Open `psql` or pgAdmin and run:

```sql
CREATE DATABASE my_college_db;
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in the project root and fill in your PostgreSQL password and a strong `JWT_SECRET`:

```powershell
Copy-Item .env.example .env
```

Key variables in `.env`:
- `DB_HOST=localhost`
- `DB_PORT=5432`
- `DB_NAME=my_college_db`
- `DB_USER=postgres`
- `DB_PASSWORD=your_postgres_password`
- `JWT_SECRET=a_long_random_secret_string`
- `ADMIN_EMAIL=admin@mycollege.edu`
- `ADMIN_PASSWORD=ChangeMe@Admin2026`
- `DEMO_DEFAULT_PASSWORD=College@2026`

### 3. Install Dependencies

```powershell
npm run install:all
```

*(Or individually: `npm --prefix server install` and `npm --prefix client install`.)*

### 4. Initialize Schema & Seed Database

```powershell
npm run db:init
npm run db:seed
```

### 5. Run Backend & Frontend

In **Terminal 1** (Backend on `http://localhost:5000`):
```powershell
npm run dev:server
```

In **Terminal 2** (Frontend on `http://localhost:5173`):
```powershell
npm run dev:client
```

Vite automatically proxies `/api` and `/uploads` requests to `http://localhost:5000`.

---

## Default Seeded Accounts

After running `npm run db:seed` (using default `.env.example` values):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@mycollege.edu` | `ChangeMe@Admin2026` (or `ADMIN_PASSWORD`) |
| **Faculty** | `sarah.jenkins@mycollege.edu` | `College@2026` (or `DEMO_DEFAULT_PASSWORD`) |
| **Faculty** | `arthur.pendelton@mycollege.edu` | `College@2026` |
| **Student** | `aarav.patel@mycollege.edu` | `College@2026` |
| **Student** | `sophia.chen@mycollege.edu` | `College@2026` |

> Change these passwords immediately before any production deployment.

---

## Project Structure

```text
my-college/
├── client/                # React 18 + Vite frontend
│   ├── public/images/     # Local campus hero image
│   └── src/
│       ├── components/    # Navbar, Footer, DataTable, Modal, DashboardCard, StatusBadge, etc.
│       ├── context/       # AuthContext, ToastContext, ThemeContext
│       ├── layouts/       # PublicLayout, DashboardLayout
│       ├── pages/
│       │   ├── public/    # 10 public website pages
│       │   ├── auth/      # Login, Register
│       │   ├── shared/    # CampusConnectPage
│       │   ├── student/   # Student portal pages
│       │   ├── faculty/   # Faculty portal pages
│       │   └── admin/     # Admin console pages
│       ├── services/api.js
│       ├── styles/index.css
│       ├── App.jsx
│       └── main.jsx
├── server/                # Express REST API backend
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── scripts/           # initDb.js, seedDb.js
│   ├── utils/helpers.js
│   ├── app.js
│   └── index.js
├── database/schema.sql    # Complete PostgreSQL schema (25 tables)
├── .env.example
└── package.json
```

---

## Production Build

```powershell
npm run build:client
npm run start:server
```

Serve `client/dist` via Nginx, Vercel, or Express static middleware with HTTPS enabled and `NODE_ENV=production`.
>>>>>>> 802fd57 (Initial - My College Website)
