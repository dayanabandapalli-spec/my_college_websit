-- =============================================================================
-- My College — Complete Relational PostgreSQL Schema
-- =============================================================================
-- Tables (19 Core + 6 Public/Audit):
--  1. users                  11. timetable              21. gallery_items
--  2. departments            12. assignments            22. testimonials
--  3. courses                13. assignment_submissions 23. contact_inquiries
--  4. student_profiles       14. notices                24. admission_applications
--  5. faculty_profiles       15. fees                   25. activity_logs
--  6. subjects               16. fee_payments
--  7. enrollments            17. conversations
--  8. attendance             18. conversation_members
--  9. examinations           19. messages
-- 10. results                20. events
-- =============================================================================

-- Helper trigger function for updated_at columns
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- -----------------------------------------------------------------------------
-- 1. USERS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id              SERIAL PRIMARY KEY,
  full_name       VARCHAR(150) NOT NULL,
  email           VARCHAR(180) NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  role            VARCHAR(20) NOT NULL CHECK (role IN ('student', 'faculty', 'admin')),
  phone           VARCHAR(30),
  avatar_url      TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email_lower ON users(LOWER(email));

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. DEPARTMENTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS departments (
  id              SERIAL PRIMARY KEY,
  code            VARCHAR(20) NOT NULL UNIQUE,
  name            VARCHAR(150) NOT NULL UNIQUE,
  description     TEXT,
  head_name       VARCHAR(150),
  building        VARCHAR(120),
  email           VARCHAR(180),
  phone           VARCHAR(30),
  established_year INTEGER CHECK (established_year IS NULL OR (established_year >= 1800 AND established_year <= 2100)),
  image_url       TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_departments_updated_at ON departments;
CREATE TRIGGER trg_departments_updated_at
  BEFORE UPDATE ON departments FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. COURSES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS courses (
  id              SERIAL PRIMARY KEY,
  department_id   INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  code            VARCHAR(30) NOT NULL UNIQUE,
  name            VARCHAR(160) NOT NULL,
  degree_level    VARCHAR(50) NOT NULL DEFAULT 'Undergraduate',
  duration_years  INTEGER NOT NULL CHECK (duration_years BETWEEN 1 AND 8),
  total_semesters INTEGER NOT NULL CHECK (total_semesters BETWEEN 1 AND 16),
  intake_capacity INTEGER NOT NULL DEFAULT 60 CHECK (intake_capacity > 0),
  annual_fee      NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (annual_fee >= 0),
  description     TEXT,
  eligibility     TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_courses_department ON courses(department_id);

DROP TRIGGER IF EXISTS trg_courses_updated_at ON courses;
CREATE TRIGGER trg_courses_updated_at
  BEFORE UPDATE ON courses FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. STUDENT PROFILES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS student_profiles (
  id                SERIAL PRIMARY KEY,
  user_id           INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  student_code      VARCHAR(40) NOT NULL UNIQUE,
  hall_ticket_no    VARCHAR(50) NOT NULL UNIQUE,
  department_id     INTEGER REFERENCES departments(id) ON DELETE SET NULL,
  course_id         INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  branch            VARCHAR(120),
  academic_year     VARCHAR(20) NOT NULL DEFAULT '2026-2027',
  current_year      INTEGER NOT NULL DEFAULT 1 CHECK (current_year BETWEEN 1 AND 6),
  current_semester  INTEGER NOT NULL DEFAULT 1 CHECK (current_semester BETWEEN 1 AND 12),
  section           VARCHAR(10) DEFAULT 'A',
  admission_date    DATE DEFAULT CURRENT_DATE,
  date_of_birth     DATE,
  gender            VARCHAR(20),
  blood_group       VARCHAR(10),
  address           TEXT,
  guardian_name     VARCHAR(150),
  guardian_phone    VARCHAR(30),
  bio               TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_profiles_dept ON student_profiles(department_id);
CREATE INDEX IF NOT EXISTS idx_student_profiles_course ON student_profiles(course_id);
CREATE INDEX IF NOT EXISTS idx_student_profiles_hall_ticket ON student_profiles(hall_ticket_no);

DROP TRIGGER IF EXISTS trg_student_profiles_updated_at ON student_profiles;
CREATE TRIGGER trg_student_profiles_updated_at
  BEFORE UPDATE ON student_profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. FACULTY PROFILES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS faculty_profiles (
  id                SERIAL PRIMARY KEY,
  user_id           INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  employee_code     VARCHAR(40) NOT NULL UNIQUE,
  department_id     INTEGER REFERENCES departments(id) ON DELETE SET NULL,
  designation       VARCHAR(120) NOT NULL DEFAULT 'Assistant Professor',
  qualification     VARCHAR(180),
  specialization    VARCHAR(200),
  experience_years  INTEGER NOT NULL DEFAULT 0 CHECK (experience_years >= 0),
  office_room       VARCHAR(60),
  office_hours      VARCHAR(120),
  joining_date      DATE DEFAULT CURRENT_DATE,
  bio               TEXT,
  show_on_website   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_faculty_profiles_dept ON faculty_profiles(department_id);

DROP TRIGGER IF EXISTS trg_faculty_profiles_updated_at ON faculty_profiles;
CREATE TRIGGER trg_faculty_profiles_updated_at
  BEFORE UPDATE ON faculty_profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. SUBJECTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS subjects (
  id              SERIAL PRIMARY KEY,
  course_id       INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  department_id   INTEGER REFERENCES departments(id) ON DELETE SET NULL,
  faculty_id      INTEGER REFERENCES faculty_profiles(id) ON DELETE SET NULL,
  code            VARCHAR(30) NOT NULL UNIQUE,
  name            VARCHAR(160) NOT NULL,
  semester        INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 12),
  section         VARCHAR(10) NOT NULL DEFAULT 'A',
  credits         INTEGER NOT NULL DEFAULT 3 CHECK (credits BETWEEN 1 AND 10),
  subject_type    VARCHAR(30) NOT NULL DEFAULT 'Core' CHECK (subject_type IN ('Core', 'Elective', 'Lab', 'Project')),
  description     TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subjects_course ON subjects(course_id);
CREATE INDEX IF NOT EXISTS idx_subjects_faculty ON subjects(faculty_id);
CREATE INDEX IF NOT EXISTS idx_subjects_semester ON subjects(semester);

DROP TRIGGER IF EXISTS trg_subjects_updated_at ON subjects;
CREATE TRIGGER trg_subjects_updated_at
  BEFORE UPDATE ON subjects FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. ENROLLMENTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS enrollments (
  id              SERIAL PRIMARY KEY,
  student_id      INTEGER NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  subject_id      INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  academic_year   VARCHAR(20) NOT NULL DEFAULT '2026-2027',
  status          VARCHAR(20) NOT NULL DEFAULT 'enrolled' CHECK (status IN ('enrolled', 'completed', 'dropped')),
  enrolled_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject_id, academic_year)
);

CREATE INDEX IF NOT EXISTS idx_enrollments_student ON enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_subject ON enrollments(subject_id);

-- -----------------------------------------------------------------------------
-- 8. ATTENDANCE (prevents duplicate student + subject + date)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS attendance (
  id              SERIAL PRIMARY KEY,
  student_id      INTEGER NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  subject_id      INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  faculty_id      INTEGER REFERENCES faculty_profiles(id) ON DELETE SET NULL,
  attendance_date DATE NOT NULL,
  status          VARCHAR(20) NOT NULL CHECK (status IN ('present', 'absent', 'late', 'excused')),
  remarks         VARCHAR(255),
  marked_by       INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject_id, attendance_date)
);

CREATE INDEX IF NOT EXISTS idx_attendance_student_date ON attendance(student_id, attendance_date DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_subject_date ON attendance(subject_id, attendance_date DESC);

DROP TRIGGER IF EXISTS trg_attendance_updated_at ON attendance;
CREATE TRIGGER trg_attendance_updated_at
  BEFORE UPDATE ON attendance FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. EXAMINATIONS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS examinations (
  id              SERIAL PRIMARY KEY,
  name            VARCHAR(160) NOT NULL,
  exam_type       VARCHAR(40) NOT NULL CHECK (exam_type IN ('Midterm', 'Final', 'Internal', 'Practical', 'Quiz')),
  course_id       INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  subject_id      INTEGER REFERENCES subjects(id) ON DELETE CASCADE,
  semester        INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 12),
  academic_year   VARCHAR(20) NOT NULL DEFAULT '2026-2027',
  exam_date       DATE NOT NULL,
  start_time      TIME,
  end_time        TIME,
  room            VARCHAR(60),
  max_marks       NUMERIC(6, 2) NOT NULL DEFAULT 100 CHECK (max_marks > 0),
  passing_marks   NUMERIC(6, 2) NOT NULL DEFAULT 40 CHECK (passing_marks >= 0),
  is_published    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exams_course ON examinations(course_id);
CREATE INDEX IF NOT EXISTS idx_exams_subject ON examinations(subject_id);

DROP TRIGGER IF EXISTS trg_examinations_updated_at ON examinations;
CREATE TRIGGER trg_examinations_updated_at
  BEFORE UPDATE ON examinations FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 10. RESULTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS results (
  id              SERIAL PRIMARY KEY,
  examination_id  INTEGER NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
  student_id      INTEGER NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  subject_id      INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  marks_obtained  NUMERIC(6, 2) NOT NULL CHECK (marks_obtained >= 0),
  max_marks       NUMERIC(6, 2) NOT NULL DEFAULT 100 CHECK (max_marks > 0),
  grade           VARCHAR(5),
  status          VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'finalized', 'published')),
  remarks         VARCHAR(255),
  entered_by      INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (examination_id, student_id, subject_id)
);

CREATE INDEX IF NOT EXISTS idx_results_student ON results(student_id);
CREATE INDEX IF NOT EXISTS idx_results_exam ON results(examination_id);

DROP TRIGGER IF EXISTS trg_results_updated_at ON results;
CREATE TRIGGER trg_results_updated_at
  BEFORE UPDATE ON results FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 11. TIMETABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS timetable (
  id              SERIAL PRIMARY KEY,
  course_id       INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  subject_id      INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  faculty_id      INTEGER REFERENCES faculty_profiles(id) ON DELETE SET NULL,
  semester        INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 12),
  section         VARCHAR(10) NOT NULL DEFAULT 'A',
  day_of_week     VARCHAR(15) NOT NULL CHECK (day_of_week IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday')),
  start_time      TIME NOT NULL,
  end_time        TIME NOT NULL,
  room            VARCHAR(60) NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_timetable_course_sem ON timetable(course_id, semester, section);
CREATE INDEX IF NOT EXISTS idx_timetable_faculty ON timetable(faculty_id);

DROP TRIGGER IF EXISTS trg_timetable_updated_at ON timetable;
CREATE TRIGGER trg_timetable_updated_at
  BEFORE UPDATE ON timetable FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 12. ASSIGNMENTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assignments (
  id              SERIAL PRIMARY KEY,
  subject_id      INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  faculty_id      INTEGER REFERENCES faculty_profiles(id) ON DELETE SET NULL,
  title           VARCHAR(200) NOT NULL,
  description     TEXT NOT NULL,
  due_date        TIMESTAMPTZ NOT NULL,
  max_score       NUMERIC(6, 2) NOT NULL DEFAULT 100 CHECK (max_score > 0),
  attachment_url  TEXT,
  status          VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed', 'draft')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assignments_subject ON assignments(subject_id);
CREATE INDEX IF NOT EXISTS idx_assignments_faculty ON assignments(faculty_id);

DROP TRIGGER IF EXISTS trg_assignments_updated_at ON assignments;
CREATE TRIGGER trg_assignments_updated_at
  BEFORE UPDATE ON assignments FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 13. ASSIGNMENT SUBMISSIONS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assignment_submissions (
  id              SERIAL PRIMARY KEY,
  assignment_id   INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id      INTEGER NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  content         TEXT,
  file_url        TEXT,
  submitted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  score           NUMERIC(6, 2) CHECK (score IS NULL OR score >= 0),
  feedback        TEXT,
  status          VARCHAR(20) NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'late', 'graded')),
  graded_by       INTEGER REFERENCES users(id) ON DELETE SET NULL,
  graded_at       TIMESTAMPTZ,
  UNIQUE (assignment_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_submissions_assignment ON assignment_submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_student ON assignment_submissions(student_id);

-- -----------------------------------------------------------------------------
-- 14. NOTICES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notices (
  id              SERIAL PRIMARY KEY,
  title           VARCHAR(220) NOT NULL,
  content         TEXT NOT NULL,
  category        VARCHAR(50) NOT NULL DEFAULT 'General' CHECK (category IN ('General', 'Academic', 'Examination', 'Event', 'Holiday', 'Placement', 'Urgent')),
  target_audience VARCHAR(20) NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all', 'students', 'faculty')),
  is_published    BOOLEAN NOT NULL DEFAULT TRUE,
  is_pinned       BOOLEAN NOT NULL DEFAULT FALSE,
  author_id       INTEGER REFERENCES users(id) ON DELETE SET NULL,
  expires_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notices_audience ON notices(target_audience, is_published);

DROP TRIGGER IF EXISTS trg_notices_updated_at ON notices;
CREATE TRIGGER trg_notices_updated_at
  BEFORE UPDATE ON notices FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 15. FEES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fees (
  id              SERIAL PRIMARY KEY,
  student_id      INTEGER NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  course_id       INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  title           VARCHAR(160) NOT NULL,
  academic_year   VARCHAR(20) NOT NULL DEFAULT '2026-2027',
  semester        INTEGER,
  total_amount    NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
  paid_amount     NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  due_date        DATE NOT NULL,
  status          VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'partial', 'paid', 'overdue')),
  description     TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fees_student ON fees(student_id);
CREATE INDEX IF NOT EXISTS idx_fees_status ON fees(status);

DROP TRIGGER IF EXISTS trg_fees_updated_at ON fees;
CREATE TRIGGER trg_fees_updated_at
  BEFORE UPDATE ON fees FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 16. FEE PAYMENTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fee_payments (
  id              SERIAL PRIMARY KEY,
  fee_id          INTEGER NOT NULL REFERENCES fees(id) ON DELETE CASCADE,
  student_id      INTEGER NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  amount          NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  payment_method  VARCHAR(40) NOT NULL DEFAULT 'Online' CHECK (payment_method IN ('Online', 'Card', 'UPI', 'Bank Transfer', 'Cash', 'Cheque')),
  transaction_ref VARCHAR(120) UNIQUE,
  notes           TEXT,
  recorded_by     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  paid_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fee_payments_fee ON fee_payments(fee_id);
CREATE INDEX IF NOT EXISTS idx_fee_payments_student ON fee_payments(student_id);

-- -----------------------------------------------------------------------------
-- 17. CONVERSATIONS (Campus Connect)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS conversations (
  id              SERIAL PRIMARY KEY,
  is_group        BOOLEAN NOT NULL DEFAULT FALSE,
  title           VARCHAR(160),
  created_by      INTEGER REFERENCES users(id) ON DELETE SET NULL,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_last_msg ON conversations(last_message_at DESC);

-- -----------------------------------------------------------------------------
-- 18. CONVERSATION MEMBERS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS conversation_members (
  id              SERIAL PRIMARY KEY,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_read_at    TIMESTAMPTZ,
  UNIQUE (conversation_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_conv_members_user ON conversation_members(user_id);
CREATE INDEX IF NOT EXISTS idx_conv_members_conv ON conversation_members(conversation_id);

-- -----------------------------------------------------------------------------
-- 19. MESSAGES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS messages (
  id              SERIAL PRIMARY KEY,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body            TEXT NOT NULL,
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  read_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conv_created ON messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_messages_unread ON messages(conversation_id, sender_id, is_read);

-- -----------------------------------------------------------------------------
-- 20. EVENTS (Public & Campus Events)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS events (
  id              SERIAL PRIMARY KEY,
  title           VARCHAR(200) NOT NULL,
  description     TEXT NOT NULL,
  category        VARCHAR(60) NOT NULL DEFAULT 'Academic',
  event_date      TIMESTAMPTZ NOT NULL,
  end_date        TIMESTAMPTZ,
  venue           VARCHAR(160) NOT NULL,
  organizer       VARCHAR(150),
  image_url       TEXT,
  is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 21. GALLERY ITEMS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS gallery_items (
  id              SERIAL PRIMARY KEY,
  title           VARCHAR(160) NOT NULL,
  category        VARCHAR(60) NOT NULL DEFAULT 'Campus',
  caption         TEXT,
  image_url       TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 22. TESTIMONIALS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS testimonials (
  id              SERIAL PRIMARY KEY,
  author_name     VARCHAR(120) NOT NULL,
  author_role     VARCHAR(120) NOT NULL,
  department      VARCHAR(120),
  quote           TEXT NOT NULL,
  rating          INTEGER NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  avatar_url      TEXT,
  is_featured     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 23. CONTACT INQUIRIES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_inquiries (
  id              SERIAL PRIMARY KEY,
  full_name       VARCHAR(150) NOT NULL,
  email           VARCHAR(180) NOT NULL,
  phone           VARCHAR(30),
  subject         VARCHAR(200) NOT NULL,
  message         TEXT NOT NULL,
  status          VARCHAR(20) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'resolved')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 24. ADMISSION APPLICATIONS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admission_applications (
  id              SERIAL PRIMARY KEY,
  full_name       VARCHAR(150) NOT NULL,
  email           VARCHAR(180) NOT NULL,
  phone           VARCHAR(30) NOT NULL,
  course_id       INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  previous_school VARCHAR(200),
  percentage      NUMERIC(5, 2) CHECK (percentage IS NULL OR (percentage >= 0 AND percentage <= 100)),
  statement       TEXT,
  status          VARCHAR(20) NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'accepted', 'waitlisted', 'rejected')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 25. ACTIVITY LOGS (for Admin Dashboard Recent Activities)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS activity_logs (
  id              SERIAL PRIMARY KEY,
  user_id         INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action          VARCHAR(120) NOT NULL,
  entity_type     VARCHAR(60),
  entity_id       INTEGER,
  details         TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON activity_logs(created_at DESC);
