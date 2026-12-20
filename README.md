My College — Full-Stack College Management System

A modern, responsive, and full-stack College Management System built using React.js, Vite, Node.js, Express.js, and PostgreSQL.

The platform provides a complete digital college environment with a public college website, student portal, faculty portal, administrator console, academic management, and private campus messaging.

---

Overview

My College is designed to simplify and digitize college administration, academic activities, student services, faculty operations, and campus communication through a unified web application.

The system supports role-based access for students, faculty members, and administrators, with dedicated dashboards and features for each user type.

Key Features

Public College Website — 10 Pages

- Home page with hero section, animated database-backed statistics, mission, departments, faculty, notices, events, gallery, testimonials, and contact CTA
- About
- Departments
- Courses
- Faculty Directory
- Admissions with online application form
- Notices
- Events
- Gallery
- Contact

Authentication & Security

- JWT-based authentication
- Bearer token and HTTP-only cookie support
- bcrypt password hashing
- Authentication rate limiting
- Protected React Router routes
- Role-based API authorization
- Student, faculty, and administrator access control

Student Portal — 11 Pages

- Dashboard with Recharts analytics
- Profile management with avatar upload
- Enrolled Courses
- Subject-wise Attendance
- Published Examination Results
- Weekly Timetable
- Assignments and submissions
- Academic Notices
- Fee Details and Payment History
- Campus Connect
- Settings with password change and dark/light theme

Faculty Portal — 12 Views

- Faculty Dashboard
- Profile Management
- Assigned Subjects
- Student Directory with class-based filtering
- Daily Attendance Marking and Editing
- Examination Marks Entry
- Result Publishing Controls
- Assignment Creation and Grading
- Teaching Timetable
- Academic Notice Posting
- Class Performance Reports
- Campus Connect
- Account Settings

Admin Console — 16 Views

- Analytics Command Center
- Recharts Bar and Donut Charts
- Audit Logs
- Student Management with CRUD Operations
- Faculty Management
- Department Management
- Course Management
- Subject Management and Faculty Assignment
- Attendance Oversight
- Examination Management and Result Publishing
- Timetable Management
- Assignment Management
- Fee Management and Payment Recording
- Notice Management
- Reports and Admission Application Review
- Campus Connect
- Admin Profile and Settings

Campus Connect — Private Messaging

- Database-backed one-to-one messaging
- Messaging between registered students, faculty, and administrators
- Contact Search
- Unread Message Indicators
- Message Timestamps
- Responsive Mobile Chat Interface

Database — 25 Relational Tables

The application uses PostgreSQL for structured, relational data storage.

Core tables:

1. users
2. student_profiles
3. faculty_profiles
4. departments
5. courses
6. subjects
7. enrollments
8. attendance
9. examinations
10. results
11. timetable
12. assignments
13. assignment_submissions
14. notices
15. fees
16. fee_payments
17. conversations
18. conversation_members
19. messages

Additional tables:

20. events
21. gallery_items
22. testimonials
23. contact_inquiries
24. admission_applications
25. activity_logs

---

Technology Stack

Technology| Purpose
React.js| Frontend UI
Vite| Frontend development and build
HTML5| Web page structure
CSS3| Styling and responsive layouts
JavaScript| Frontend functionality
Node.js| Backend runtime
Express.js| REST API and server
PostgreSQL| Relational database
JWT| Authentication
bcrypt| Password hashing
Recharts| Dashboard analytics

---

Prerequisites

Install the following before running the project:

- Node.js 18 or higher
- npm
- PostgreSQL 14 or higher
- Git
- A code editor such as Visual Studio Code

---

Project Structure

my-college/
│
├── client/
│   ├── public/
│   │   └── images/
│   │
│   └── src/
│       ├── components/
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   ├── ToastContext.jsx
│       │   └── ThemeContext.jsx
│       │
│       ├── layouts/
│       │   ├── PublicLayout.jsx
│       │   └── DashboardLayout.jsx
│       │
│       ├── pages/
│       │   ├── public/
│       │   ├── auth/
│       │   ├── shared/
│       │   ├── student/
│       │   ├── faculty/
│       │   └── admin/
│       │
│       ├── services/
│       │   └── api.js
│       │
│       ├── styles/
│       │   └── index.css
│       │
│       ├── App.jsx
│       └── main.jsx
│
├── server/
│   ├── config/
│   │   └── db.js
│   │
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   │
│   ├── scripts/
│   │   ├── initDb.js
│   │   └── seedDb.js
│   │
│   ├── utils/
│   │   └── helpers.js
│   │
│   ├── app.js
│   └── index.js
│
├── database/
│   └── schema.sql
│
├── .env.example
├── .gitignore
├── package.json
└── README.md

---

Installation & Setup

1. Clone the Repository

git clone YOUR_GITHUB_REPOSITORY_URL
cd my-college

Replace the repository URL with your actual GitHub repository URL.

2. Create the PostgreSQL Database

Open PostgreSQL using pgAdmin or the psql terminal.

Create the database:

CREATE DATABASE my_college_db;

3. Configure Environment Variables

Copy ".env.example" to ".env".

Using PowerShell:

Copy-Item .env.example .env

Using Linux or macOS:

cp .env.example .env

Configure the required environment variables in your local ".env" file.

Example configuration:

PORT=5000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=my_college_db
DB_USER=postgres
DB_PASSWORD=your_local_database_password

JWT_SECRET=your_long_random_secret

ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_strong_admin_password

DEMO_DEFAULT_PASSWORD=your_demo_password

Important: The values above are placeholders. Use your own credentials locally. Never commit your actual ".env" file to GitHub.

4. Install Dependencies

Install the backend and frontend dependencies:

npm run install:all

Alternatively:

npm --prefix server install
npm --prefix client install

5. Initialize the Database

Run the database initialization script:

npm run db:init

This initializes the database schema.

6. Seed the Database

Run:

npm run db:seed

This inserts initial development or demo data according to the seed script configuration.

Use secure credentials and ensure demo accounts are disabled or securely configured before production deployment.

7. Start the Backend Server

Open Terminal 1:

npm run dev:server

Backend API:

http://localhost:5000

8. Start the Frontend

Open Terminal 2:

npm run dev:client

Frontend development server:

http://localhost:5173

Vite proxies "/api" and "/uploads" requests to the backend server at "http://localhost:5000", according to the development configuration.

---

Production Build

Build the frontend:

npm run build:client

Start the backend:

npm run start:server

The frontend production build is generated in:

client/dist/

The production application can be deployed using suitable frontend and backend hosting services.

Configure the following before deployment:

- Production environment variables
- PostgreSQL production database
- HTTPS
- Secure authentication cookies
- Production CORS settings
- Database access restrictions
- Secure administrator account
- Production frontend API URL
- File upload storage
- Database backups

---

Security Guidelines

- Never commit ".env" files or real credentials.
- Keep database passwords and JWT secrets in environment variables.
- Never publish real administrator passwords.
- Use strong, unique passwords for production accounts.
- Use bcrypt or another secure password hashing method.
- Protect private API endpoints with authentication and authorization.
- Disable insecure demo accounts in production.
- Enable HTTPS for production deployments.
- Restrict database access to authorized services.
- Validate and sanitize user input.
- Keep dependencies updated.

---

Demo Access

Demo accounts may be configured for local development and testing.

Demo credentials are not published in this repository.

For access to a live demonstration, contact the project administrator.

---

Future Enhancements

Potential future improvements include:

- Email notifications
- Online fee payment gateway
- Advanced academic analytics
- Mobile application integration
- Cloud-based document storage
- Automated attendance reporting
- AI-powered academic assistance

---

Author

Your Name

Full-Stack Web Development Project

---

License

This project is available for educational and portfolio purposes.

Add an appropriate open-source license if you intend to allow public reuse and distribution.

---

Acknowledgements

Built using modern web development technologies to provide a centralized and efficient college management experience.