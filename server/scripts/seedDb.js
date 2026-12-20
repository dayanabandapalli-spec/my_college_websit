const bcrypt = require('bcrypt');
const { pool, withTransaction } = require('../config/db');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const SALT_ROUNDS = 10;

async function upsertUser(client, { full_name, email, passwordHash, role, phone, avatar_url }) {
  const existing = await client.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email]);
  if (existing.rows.length > 0) return existing.rows[0].id;
  const res = await client.query(
    `INSERT INTO users (full_name, email, password_hash, role, phone, avatar_url)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [full_name, email.toLowerCase(), passwordHash, role, phone || null, avatar_url || null]
  );
  return res.rows[0].id;
}

async function seedDatabase() {
  console.log('Seeding My College database...');

  const adminName = process.env.ADMIN_NAME || 'Dr. Eleanor Vance';
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@mycollege.edu';
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe@Admin2026';
  const demoPassword = process.env.DEMO_DEFAULT_PASSWORD || 'College@2026';

  const adminHash = await bcrypt.hash(adminPassword, SALT_ROUNDS);
  const demoHash = await bcrypt.hash(demoPassword, SALT_ROUNDS);

  await withTransaction(async (client) => {
    // 1. Admin Account
    const adminId = await upsertUser(client, {
      full_name: adminName,
      email: adminEmail,
      passwordHash: adminHash,
      role: 'admin',
      phone: '+1 (555) 100-0001',
    });

    // 2. Departments
    const deptData = [
      ['CSE', 'Computer Science & Engineering', 'Pioneering research and hands-on education in AI, distributed systems, cybersecurity, and software architecture.', 'Dr. Arthur Pendelton', 'Turing Block, Floor 3', 'cse@mycollege.edu', '+1 (555) 201-1001', 1998],
      ['ECE', 'Electronics & Communication', 'Bridging embedded systems, VLSI design, robotics, and next-generation wireless networks.', 'Dr. Maya Krishnan', 'Maxwell Hall, Floor 2', 'ece@mycollege.edu', '+1 (555) 201-1002', 1999],
      ['ME', 'Mechanical Engineering', 'Focused on sustainable manufacturing, CAD/CAM automation, thermal sciences, and aerospace dynamics.', 'Dr. Robert Delgado', 'Newton Wing, Floor 1', 'me@mycollege.edu', '+1 (555) 201-1003', 1995],
      ['BBA', 'Business Administration', 'Developing ethical business leaders with expertise in finance, analytics, strategy, and entrepreneurship.', 'Dr. Clara Bennett', 'Founders Tower, Floor 4', 'bba@mycollege.edu', '+1 (555) 201-1004', 2004],
      ['DS', 'Data Science & AI', 'Interdisciplinary program uniting statistical modeling, deep learning, and ethical data engineering.', 'Dr. Vikram Sharma', 'Turing Block, Floor 5', 'ds@mycollege.edu', '+1 (555) 201-1005', 2019],
    ];

    const deptIds = {};
    for (const d of deptData) {
      const res = await client.query(
        `INSERT INTO departments (code, name, description, head_name, building, email, phone, established_year)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        d
      );
      deptIds[d[0]] = res.rows[0].id;
    }

    // 3. Courses
    const courseData = [
      ['CSE', 'BTECH-CSE', 'B.Tech Computer Science', 'Undergraduate', 4, 8, 120, 12500, 'Comprehensive degree covering algorithms, operating systems, cloud computing, databases, and full-stack software engineering.', 'High school diploma with strong mathematics and physics background.'],
      ['DS', 'BTECH-AI', 'B.Tech AI & Data Science', 'Undergraduate', 4, 8, 60, 13800, 'Specialized curriculum focused on machine learning, natural language processing, big data pipelines, and visual analytics.', 'High school diploma with mathematics and computer fundamentals.'],
      ['ECE', 'BTECH-ECE', 'B.Tech Electronics & Comm.', 'Undergraduate', 4, 8, 90, 11800, 'Hands-on program in digital circuits, IoT, signal processing, telecommunications, and hardware-software co-design.', 'High school diploma with physics and mathematics.'],
      ['ME', 'BTECH-ME', 'B.Tech Mechanical Eng.', 'Undergraduate', 4, 8, 60, 11200, 'Industry-aligned training in robotics, thermodynamics, precision design, and green energy systems.', 'High school diploma with physics, chemistry, and mathematics.'],
      ['BBA', 'BBA-HON', 'BBA (Honours) Management', 'Undergraduate', 3, 6, 80, 9600, 'Dynamic undergraduate management program blending economics, corporate finance, digital marketing, and leadership.', 'High school diploma in any discipline.'],
      ['CSE', 'MTECH-CSE', 'M.Tech Software Systems', 'Postgraduate', 2, 4, 30, 15200, 'Advanced postgraduate degree emphasizing distributed architecture, research methodology, and production AI engineering.', 'Bachelor degree in CS/IT or equivalent with minimum 60%.'],
    ];

    const courseIds = {};
    for (const c of courseData) {
      const res = await client.query(
        `INSERT INTO courses (department_id, code, name, degree_level, duration_years, total_semesters, intake_capacity, annual_fee, description, eligibility)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [deptIds[c[0]], ...c.slice(1)]
      );
      courseIds[c[1]] = res.rows[0].id;
    }

    // 4. Faculty Profiles
    const facultySeed = [
      { name: 'Dr. Arthur Pendelton', email: 'arthur.pendelton@mycollege.edu', phone: '+1 (555) 301-1001', code: 'FAC-1001', dept: 'CSE', desig: 'Professor & HOD', qual: 'Ph.D. Computer Science, MIT', spec: 'Distributed Systems & Cloud', exp: 16, room: 'TB-301', hours: 'Mon & Wed, 2:00 PM - 4:00 PM', bio: 'Published researcher with 45+ peer-reviewed papers on fault-tolerant cloud infrastructure.' },
      { name: 'Prof. Sarah Jenkins', email: 'sarah.jenkins@mycollege.edu', phone: '+1 (555) 301-1002', code: 'FAC-1002', dept: 'CSE', desig: 'Associate Professor', qual: 'Ph.D. Software Engineering, Stanford', spec: 'Algorithms & Database Systems', exp: 11, room: 'TB-312', hours: 'Tue & Thu, 11:00 AM - 1:00 PM', bio: 'Passionate educator mentoring undergraduate capstone teams in enterprise web systems.' },
      { name: 'Dr. Vikram Sharma', email: 'vikram.sharma@mycollege.edu', phone: '+1 (555) 301-1003', code: 'FAC-1003', dept: 'DS', desig: 'Professor & HOD', qual: 'Ph.D. Machine Learning, CMU', spec: 'Deep Learning & NLP', exp: 14, room: 'TB-502', hours: 'Mon & Fri, 1:00 PM - 3:00 PM', bio: 'Leads the Applied AI Lab collaborating with healthcare and climate analytics partners.' },
      { name: 'Dr. Maya Krishnan', email: 'maya.krishnan@mycollege.edu', phone: '+1 (555) 301-1004', code: 'FAC-1004', dept: 'ECE', desig: 'Professor & HOD', qual: 'Ph.D. Electrical Eng., Caltech', spec: 'VLSI & Embedded IoT', exp: 15, room: 'MH-201', hours: 'Wed & Fri, 10:00 AM - 12:00 PM', bio: 'Specializes in low-power sensor networks and smart campus automation projects.' },
      { name: 'Prof. Daniel Brooks', email: 'daniel.brooks@mycollege.edu', phone: '+1 (555) 301-1005', code: 'FAC-1005', dept: 'BBA', desig: 'Senior Lecturer', qual: 'MBA Finance, Wharton', spec: 'Corporate Finance & Analytics', exp: 9, room: 'FT-410', hours: 'Tue & Thu, 2:00 PM - 4:00 PM', bio: 'Former strategy consultant bringing real-world case studies into the classroom.' },
      { name: 'Dr. Robert Delgado', email: 'robert.delgado@mycollege.edu', phone: '+1 (555) 301-1006', code: 'FAC-1006', dept: 'ME', desig: 'Professor & HOD', qual: 'Ph.D. Mechanical Eng., Georgia Tech', spec: 'Robotics & Sustainable Energy', exp: 18, room: 'NW-105', hours: 'Mon & Thu, 3:00 PM - 5:00 PM', bio: 'Directs the Mechatronics Studio and advises the solar vehicle engineering club.' },
    ];

    const facultyProfileIds = {};
    const facultyUserIds = {};
    for (const f of facultySeed) {
      const uId = await upsertUser(client, {
        full_name: f.name,
        email: f.email,
        passwordHash: demoHash,
        role: 'faculty',
        phone: f.phone,
      });
      facultyUserIds[f.code] = uId;
      const res = await client.query(
        `INSERT INTO faculty_profiles (user_id, employee_code, department_id, designation, qualification, specialization, experience_years, office_room, office_hours, bio)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (user_id) DO UPDATE SET designation = EXCLUDED.designation
         RETURNING id`,
        [uId, f.code, deptIds[f.dept], f.desig, f.qual, f.spec, f.exp, f.room, f.hours, f.bio]
      );
      facultyProfileIds[f.code] = res.rows[0].id;
    }

    // 5. Subjects
    const subjectSeed = [
      ['BTECH-CSE', 'CSE', 'FAC-1002', 'CS301', 'Database Management Systems', 3, 'A', 4, 'Core', 'Relational design, SQL optimization, indexing, transactions, and PostgreSQL internals.'],
      ['BTECH-CSE', 'CSE', 'FAC-1001', 'CS302', 'Data Structures & Algorithms', 3, 'A', 4, 'Core', 'Trees, graphs, dynamic programming, amortized analysis, and algorithmic problem solving.'],
      ['BTECH-CSE', 'CSE', 'FAC-1001', 'CS303', 'Operating Systems', 3, 'A', 3, 'Core', 'Processes, threads, scheduling, virtual memory, file systems, and concurrency control.'],
      ['BTECH-CSE', 'CSE', 'FAC-1002', 'CS304', 'Full-Stack Web Engineering', 3, 'A', 3, 'Lab', 'Modern React architectures, REST APIs, security best practices, and cloud deployment.'],
      ['BTECH-AI', 'DS', 'FAC-1003', 'DS301', 'Machine Learning Foundations', 3, 'A', 4, 'Core', 'Supervised and unsupervised learning, evaluation metrics, and neural network basics.'],
      ['BTECH-ECE', 'ECE', 'FAC-1004', 'EC301', 'Digital Signal Processing', 3, 'A', 4, 'Core', 'Fourier transforms, filter design, and real-time embedded signal processing.'],
      ['BBA-HON', 'BBA', 'FAC-1005', 'BA201', 'Corporate Finance', 2, 'A', 3, 'Core', 'Capital budgeting, valuation models, portfolio theory, and financial risk management.'],
      ['BTECH-ME', 'ME', 'FAC-1006', 'ME301', 'Robotics & Control Systems', 3, 'A', 4, 'Core', 'Kinematics, PID controllers, actuators, and autonomous mobile robot design.'],
    ];

    const subjectIds = {};
    for (const s of subjectSeed) {
      const res = await client.query(
        `INSERT INTO subjects (course_id, department_id, faculty_id, code, name, semester, section, credits, subject_type, description)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [courseIds[s[0]], deptIds[s[1]], facultyProfileIds[s[2]], ...s.slice(3)]
      );
      subjectIds[s[3]] = res.rows[0].id;
    }

    // 6. Students
    const studentSeed = [
      { name: 'Aarav Patel', email: 'aarav.patel@mycollege.edu', phone: '+1 (555) 401-2001', code: 'STU-2026-001', ht: 'MC26CSE001', dept: 'CSE', course: 'BTECH-CSE', branch: 'Computer Science', year: 2, sem: 3, section: 'A' },
      { name: 'Sophia Chen', email: 'sophia.chen@mycollege.edu', phone: '+1 (555) 401-2002', code: 'STU-2026-002', ht: 'MC26CSE002', dept: 'CSE', course: 'BTECH-CSE', branch: 'Computer Science', year: 2, sem: 3, section: 'A' },
      { name: 'Liam O’Connor', email: 'liam.oconnor@mycollege.edu', phone: '+1 (555) 401-2003', code: 'STU-2026-003', ht: 'MC26CSE003', dept: 'CSE', course: 'BTECH-CSE', branch: 'Computer Science', year: 2, sem: 3, section: 'A' },
      { name: 'Priya Nair', email: 'priya.nair@mycollege.edu', phone: '+1 (555) 401-2004', code: 'STU-2026-004', ht: 'MC26CSE004', dept: 'CSE', course: 'BTECH-CSE', branch: 'Computer Science', year: 2, sem: 3, section: 'A' },
      { name: 'Marcus Washington', email: 'marcus.w@mycollege.edu', phone: '+1 (555) 401-2005', code: 'STU-2026-005', ht: 'MC26AI001', dept: 'DS', course: 'BTECH-AI', branch: 'Artificial Intelligence', year: 2, sem: 3, section: 'A' },
      { name: 'Elena Rodriguez', email: 'elena.rodriguez@mycollege.edu', phone: '+1 (555) 401-2006', code: 'STU-2026-006', ht: 'MC26ECE001', dept: 'ECE', course: 'BTECH-ECE', branch: 'Electronics & Comm.', year: 2, sem: 3, section: 'A' },
      { name: 'Noah Kim', email: 'noah.kim@mycollege.edu', phone: '+1 (555) 401-2007', code: 'STU-2026-007', ht: 'MC26BBA001', dept: 'BBA', course: 'BBA-HON', branch: 'Finance & Strategy', year: 1, sem: 2, section: 'A' },
      { name: 'Isabella Morales', email: 'isabella.m@mycollege.edu', phone: '+1 (555) 401-2008', code: 'STU-2026-008', ht: 'MC26ME001', dept: 'ME', course: 'BTECH-ME', branch: 'Robotics', year: 2, sem: 3, section: 'A' },
    ];

    const studentProfileIds = {};
    const studentUserIds = {};
    for (const st of studentSeed) {
      const uId = await upsertUser(client, {
        full_name: st.name,
        email: st.email,
        passwordHash: demoHash,
        role: 'student',
        phone: st.phone,
      });
      studentUserIds[st.ht] = uId;
      const res = await client.query(
        `INSERT INTO student_profiles (user_id, student_code, hall_ticket_no, department_id, course_id, branch, academic_year, current_year, current_semester, section, guardian_name, guardian_phone)
         VALUES ($1,$2,$3,$4,$5,$6,'2026-2027',$7,$8,$9,$10,$11)
         ON CONFLICT (user_id) DO UPDATE SET branch = EXCLUDED.branch
         RETURNING id`,
        [uId, st.code, st.ht, deptIds[st.dept], courseIds[st.course], st.branch, st.year, st.sem, st.section, `${st.name.split(' ')[1]} Sr.`, '+1 (555) 700-9900']
      );
      studentProfileIds[st.ht] = res.rows[0].id;
    }

    // 7. Enrollments
    const cseStudents = ['MC26CSE001', 'MC26CSE002', 'MC26CSE003', 'MC26CSE004'];
    const cseSubjects = ['CS301', 'CS302', 'CS303', 'CS304'];
    for (const ht of cseStudents) {
      for (const sc of cseSubjects) {
        await client.query(
          `INSERT INTO enrollments (student_id, subject_id, academic_year, status)
           VALUES ($1,$2,'2026-2027','enrolled')
           ON CONFLICT (student_id, subject_id, academic_year) DO NOTHING`,
          [studentProfileIds[ht], subjectIds[sc]]
        );
      }
    }
    const extraEnroll = [
      ['MC26AI001', 'DS301'], ['MC26AI001', 'CS302'],
      ['MC26ECE001', 'EC301'], ['MC26BBA001', 'BA201'], ['MC26ME001', 'ME301'],
    ];
    for (const [ht, sc] of extraEnroll) {
      await client.query(
        `INSERT INTO enrollments (student_id, subject_id, academic_year, status)
         VALUES ($1,$2,'2026-2027','enrolled')
         ON CONFLICT (student_id, subject_id, academic_year) DO NOTHING`,
        [studentProfileIds[ht], subjectIds[sc]]
      );
    }

    // 8. Attendance (past 10 weekdays for CSE students)
    const today = new Date();
    const attendanceStatuses = ['present', 'present', 'present', 'present', 'late', 'present', 'present', 'absent', 'present', 'present'];
    for (let i = 1; i <= 10; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      for (let sIdx = 0; sIdx < cseStudents.length; sIdx++) {
        const ht = cseStudents[sIdx];
        for (let subIdx = 0; subIdx < cseSubjects.length; subIdx++) {
          const sc = cseSubjects[subIdx];
          const status = attendanceStatuses[(i + sIdx + subIdx) % attendanceStatuses.length];
          const facCode = subIdx === 0 || subIdx === 3 ? 'FAC-1002' : 'FAC-1001';
          await client.query(
            `INSERT INTO attendance (student_id, subject_id, faculty_id, attendance_date, status, marked_by)
             VALUES ($1,$2,$3,$4,$5,$6)
             ON CONFLICT (student_id, subject_id, attendance_date) DO NOTHING`,
            [studentProfileIds[ht], subjectIds[sc], facultyProfileIds[facCode], dateStr, status, facultyUserIds[facCode]]
          );
        }
      }
    }

    // 9. Examinations & Results
    const existingExams = await client.query('SELECT COUNT(*)::int AS cnt FROM examinations');
    if (existingExams.rows[0].cnt === 0) {
      const ex1 = await client.query(
        `INSERT INTO examinations (name, exam_type, course_id, subject_id, semester, academic_year, exam_date, start_time, end_time, room, max_marks, passing_marks, is_published)
         VALUES ('Midterm Examination 2026', 'Midterm', $1, $2, 3, '2026-2027', CURRENT_DATE - INTERVAL '18 days', '09:30', '11:30', 'Exam Hall A', 100, 40, TRUE)
         RETURNING id`,
        [courseIds['BTECH-CSE'], subjectIds['CS301']]
      );
      const ex2 = await client.query(
        `INSERT INTO examinations (name, exam_type, course_id, subject_id, semester, academic_year, exam_date, start_time, end_time, room, max_marks, passing_marks, is_published)
         VALUES ('Midterm Examination 2026', 'Midterm', $1, $2, 3, '2026-2027', CURRENT_DATE - INTERVAL '16 days', '09:30', '11:30', 'Exam Hall A', 100, 40, TRUE)
         RETURNING id`,
        [courseIds['BTECH-CSE'], subjectIds['CS302']]
      );
      const ex3 = await client.query(
        `INSERT INTO examinations (name, exam_type, course_id, subject_id, semester, academic_year, exam_date, start_time, end_time, room, max_marks, passing_marks, is_published)
         VALUES ('Internal Assessment 2', 'Internal', $1, $2, 3, '2026-2027', CURRENT_DATE + INTERVAL '14 days', '14:00', '15:30', 'TB-204', 50, 20, FALSE)
         RETURNING id`,
        [courseIds['BTECH-CSE'], subjectIds['CS303']]
      );

      const marksMap = [
        [ex1.rows[0].id, 'CS301', [92, 87, 74, 95], 'FAC-1002'],
        [ex2.rows[0].id, 'CS302', [88, 91, 69, 84], 'FAC-1001'],
      ];
      for (const [examId, sc, marksArr, facCode] of marksMap) {
        for (let i = 0; i < cseStudents.length; i++) {
          const m = marksArr[i];
          const grade = m >= 90 ? 'A+' : m >= 80 ? 'A' : m >= 70 ? 'B+' : m >= 60 ? 'B' : 'C';
          await client.query(
            `INSERT INTO results (examination_id, student_id, subject_id, marks_obtained, max_marks, grade, status, entered_by)
             VALUES ($1,$2,$3,$4,100,$5,'published',$6)
             ON CONFLICT (examination_id, student_id, subject_id) DO NOTHING`,
            [examId, studentProfileIds[cseStudents[i]], subjectIds[sc], m, grade, facultyUserIds[facCode]]
          );
        }
      }
      // Keep reference used
      void ex3;
    }

    // 10. Timetable
    const existingTT = await client.query('SELECT COUNT(*)::int AS cnt FROM timetable');
    if (existingTT.rows[0].cnt === 0) {
      const slots = [
        ['Monday', '09:00', '10:00', 'CS301', 'FAC-1002', 'TB-301'],
        ['Monday', '10:15', '11:15', 'CS302', 'FAC-1001', 'TB-304'],
        ['Monday', '13:30', '15:00', 'CS304', 'FAC-1002', 'Lab-2'],
        ['Tuesday', '09:00', '10:00', 'CS303', 'FAC-1001', 'TB-202'],
        ['Tuesday', '10:15', '11:15', 'CS301', 'FAC-1002', 'TB-301'],
        ['Wednesday', '09:00', '10:00', 'CS302', 'FAC-1001', 'TB-304'],
        ['Wednesday', '11:30', '12:30', 'CS303', 'FAC-1001', 'TB-202'],
        ['Thursday', '09:00', '10:30', 'CS304', 'FAC-1002', 'Lab-2'],
        ['Thursday', '11:00', '12:00', 'CS301', 'FAC-1002', 'TB-301'],
        ['Friday', '10:00', '11:00', 'CS302', 'FAC-1001', 'TB-304'],
        ['Friday', '11:15', '12:15', 'CS303', 'FAC-1001', 'TB-202'],
      ];
      for (const [day, st, en, sc, fc, room] of slots) {
        await client.query(
          `INSERT INTO timetable (course_id, subject_id, faculty_id, semester, section, day_of_week, start_time, end_time, room)
           VALUES ($1,$2,$3,3,'A',$4,$5,$6,$7)`,
          [courseIds['BTECH-CSE'], subjectIds[sc], facultyProfileIds[fc], day, st, en, room]
        );
      }
    }

    // 11. Assignments
    const existingAsgn = await client.query('SELECT COUNT(*)::int AS cnt FROM assignments');
    if (existingAsgn.rows[0].cnt === 0) {
      const a1 = await client.query(
        `INSERT INTO assignments (subject_id, faculty_id, title, description, due_date, max_score, status)
         VALUES ($1,$2,'PostgreSQL Schema Normalization Lab','Design a 3NF schema for a multi-branch library system with ERD, indexes, and sample queries.', NOW() + INTERVAL '5 days', 100, 'active')
         RETURNING id`,
        [subjectIds['CS301'], facultyProfileIds['FAC-1002']]
      );
      await client.query(
        `INSERT INTO assignments (subject_id, faculty_id, title, description, due_date, max_score, status)
         VALUES ($1,$2,'Graph Shortest Path Benchmark','Implement Dijkstra and A* in JavaScript or Python and compare runtimes on sparse vs dense graphs.', NOW() + INTERVAL '9 days', 100, 'active')`,
        [subjectIds['CS302'], facultyProfileIds['FAC-1001']]
      );
      await client.query(
        `INSERT INTO assignments (subject_id, faculty_id, title, description, due_date, max_score, status)
         VALUES ($1,$2,'REST API Authentication Audit','Submit a concise security report analyzing JWT rotation, bcrypt work factors, and RBAC guards.', NOW() + INTERVAL '12 days', 50, 'active')`,
        [subjectIds['CS304'], facultyProfileIds['FAC-1002']]
      );
      await client.query(
        `INSERT INTO assignment_submissions (assignment_id, student_id, content, score, feedback, status, graded_by, graded_at)
         VALUES ($1,$2,'Completed normalized schema with B-tree indexes and foreign key cascade documentation.',94,'Excellent indexing strategy and clear ERD explanation.','graded',$3,NOW())`,
        [a1.rows[0].id, studentProfileIds['MC26CSE002'], facultyUserIds['FAC-1002']]
      );
    }

    // 12. Fees & Fee Payments
    const existingFees = await client.query('SELECT COUNT(*)::int AS cnt FROM fees');
    if (existingFees.rows[0].cnt === 0) {
      const feeConfigs = [
        ['MC26CSE001', 'BTECH-CSE', 'Semester 3 Tuition Fee', 6250, 6250, 'paid', '2026-09-15'],
        ['MC26CSE001', 'BTECH-CSE', 'Laboratory & Cloud Access Fee', 850, 400, 'partial', '2026-12-30'],
        ['MC26CSE002', 'BTECH-CSE', 'Semester 3 Tuition Fee', 6250, 6250, 'paid', '2026-09-15'],
        ['MC26CSE003', 'BTECH-CSE', 'Semester 3 Tuition Fee', 6250, 3000, 'partial', '2026-12-28'],
        ['MC26CSE004', 'BTECH-CSE', 'Semester 3 Tuition Fee', 6250, 0, 'pending', '2027-01-15'],
        ['MC26AI001', 'BTECH-AI', 'Semester 3 Tuition Fee', 6900, 6900, 'paid', '2026-09-15'],
        ['MC26ECE001', 'BTECH-ECE', 'Semester 3 Tuition Fee', 5900, 5900, 'paid', '2026-09-15'],
        ['MC26BBA001', 'BBA-HON', 'Semester 2 Tuition Fee', 4800, 2400, 'partial', '2026-12-31'],
      ];
      for (const [ht, cc, title, total, paid, status, due] of feeConfigs) {
        const feeRes = await client.query(
          `INSERT INTO fees (student_id, course_id, title, academic_year, semester, total_amount, paid_amount, due_date, status)
           VALUES ($1,$2,$3,'2026-2027',3,$4,$5,$6,$7) RETURNING id`,
          [studentProfileIds[ht], courseIds[cc], title, total, paid, due, status]
        );
        if (paid > 0) {
          await client.query(
            `INSERT INTO fee_payments (fee_id, student_id, amount, payment_method, transaction_ref, notes, recorded_by)
             VALUES ($1,$2,$3,'Online',$4,'Seeded initial payment record',$5)`,
            [feeRes.rows[0].id, studentProfileIds[ht], paid, `TXN-SEED-${feeRes.rows[0].id}-01`, adminId]
          );
        }
      }
    }

    // 13. Notices
    const existingNotices = await client.query('SELECT COUNT(*)::int AS cnt FROM notices');
    if (existingNotices.rows[0].cnt === 0) {
      const notices = [
        ['Spring 2027 Admissions Now Open', 'Applications for undergraduate and postgraduate programs for the 2027 intake are officially open. Early applicants qualify for merit scholarships up to 40%.', 'General', 'all', true],
        ['Midterm Results Published for CSE Semester 3', 'Students enrolled in B.Tech Computer Science Semester 3 can now inspect their verified midterm marks and grade sheets via the Examination Results page.', 'Examination', 'students', true],
        ['Faculty Curriculum Review Summit', 'All department heads and faculty members are invited to the Academic Council hall on Friday at 3:00 PM to review the AI-assisted lab syllabus updates.', 'Academic', 'faculty', false],
        ['Annual TechFest “NovaSpark 2027” Registrations', 'Team registrations for the 36-hour hackathon, robotics arena, and startup pitch contest close on January 10, 2027. Exciting prizes and internship tracks await.', 'Event', 'all', false],
        ['Campus Career Fair & Placement Drive', 'Over 45 top technology, finance, and engineering employers will visit the My College auditorium next month. Final-year students must upload updated resumes.', 'Placement', 'students', false],
      ];
      for (const [title, content, cat, aud, pinned] of notices) {
        await client.query(
          `INSERT INTO notices (title, content, category, target_audience, is_published, is_pinned, author_id)
           VALUES ($1,$2,$3,$4,TRUE,$5,$6)`,
          [title, content, cat, aud, pinned, adminId]
        );
      }
    }

    // 14. Events
    const existingEvents = await client.query('SELECT COUNT(*)::int AS cnt FROM events');
    if (existingEvents.rows[0].cnt === 0) {
      await client.query(
        `INSERT INTO events (title, description, category, event_date, venue, organizer, is_featured)
         VALUES
         ('NovaSpark 2027 Hackathon', 'A flagship 36-hour innovation sprint uniting 400+ student builders across AI, FinTech, and Sustainable Tech tracks.', 'Technology', NOW() + INTERVAL '25 days', 'Main Innovation Arena', 'Department of CSE', TRUE),
         ('Global AI & Ethics Symposium', 'Keynote talks and panel discussions with leading industry researchers exploring responsible machine learning deployment.', 'Academic', NOW() + INTERVAL '18 days', 'Grand Auditorium', 'AI Research Center', TRUE),
         ('Annual Cultural Harmony Night', 'An evening celebrating music, theater, international cuisines, and student performing arts clubs under the stars.', 'Cultural', NOW() + INTERVAL '35 days', 'Central Courtyard Lawn', 'Student Cultural Council', TRUE),
         ('Inter-Collegiate Robotics Cup', 'Autonomous rover challenges, drone navigation courses, and precision mechanical engineering showcases.', 'Engineering', NOW() + INTERVAL '42 days', 'Newton Engineering Wing', 'Robotics & ME Society', FALSE)`
      );
    }

    // 15. Gallery Items
    const existingGallery = await client.query('SELECT COUNT(*)::int AS cnt FROM gallery_items');
    if (existingGallery.rows[0].cnt === 0) {
      await client.query(
        `INSERT INTO gallery_items (title, category, caption, image_url)
         VALUES
         ('Main Campus Courtyard', 'Campus', 'Golden hour over the central quadrangle and academic limestone facade.', '/images/campus-hero.jpg'),
         ('Turing Innovation Labs', 'Academics', 'High-performance computing labs powering AI and cloud engineering coursework.', 'https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=900&q=80'),
         ('Central Knowledge Library', 'Facilities', 'Quiet reading galleries, digital research terminals, and collaborative pods.', 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=900&q=80'),
         ('Annual Convocation Day', 'Events', 'Celebrating graduates stepping forward into global careers and research.', 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=900&q=80'),
         ('Collaborative Student Commons', 'Student Life', 'Open spaces designed for project brainstorming and club gatherings.', 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80'),
         ('Grand Lecture Auditorium', 'Facilities', 'Tiered acoustic hall hosting keynotes, hackathons, and cultural showcases.', 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80')`
      );
    }

    // 16. Testimonials
    const existingTest = await client.query('SELECT COUNT(*)::int AS cnt FROM testimonials');
    if (existingTest.rows[0].cnt === 0) {
      await client.query(
        `INSERT INTO testimonials (author_name, author_role, department, quote, rating, is_featured)
         VALUES
         ('Ananya Rao', 'Class of 2025 · Software Engineer at Meridian Cloud', 'Computer Science', 'My College gave me both rigorous theoretical foundations and real project mentorship. The faculty truly invest in seeing every student succeed.', 5, TRUE),
         ('David Osei', 'Final Year Student · Robotics Club Lead', 'Mechanical Engineering', 'From the modern fabrication labs to Campus Connect discussions with professors, the collaborative culture here is unmatched.', 5, TRUE),
         ('Rachel Greenwald', 'Class of 2024 · Quantitative Analyst', 'Business Administration', 'The interdisciplinary electives in analytics and finance prepared me seamlessly for my career right out of graduation.', 5, TRUE)`
      );
    }

    // 17. Seed one private Campus Connect conversation between Aarav & Prof. Sarah Jenkins
    const existingConv = await client.query('SELECT COUNT(*)::int AS cnt FROM conversations');
    if (existingConv.rows[0].cnt === 0) {
      const convRes = await client.query(
        `INSERT INTO conversations (is_group, created_by, last_message_at) VALUES (FALSE, $1, NOW()) RETURNING id`,
        [studentUserIds['MC26CSE001']]
      );
      const cId = convRes.rows[0].id;
      await client.query(
        `INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1, $2), ($1, $3)`,
        [cId, studentUserIds['MC26CSE001'], facultyUserIds['FAC-1002']]
      );
      await client.query(
        `INSERT INTO messages (conversation_id, sender_id, body, is_read, read_at)
         VALUES
         ($1, $2, 'Hello Prof. Jenkins! I had a quick question about indexing in the CS301 PostgreSQL Normalization lab.', TRUE, NOW()),
         ($1, $3, 'Hi Aarav! Of course — make sure you index all foreign keys used in frequent JOINs and note the query plan improvement.', FALSE, NULL)`,
        [cId, studentUserIds['MC26CSE001'], facultyUserIds['FAC-1002']]
      );
    }

    // 18. Initial Activity Log
    const existingLogs = await client.query('SELECT COUNT(*)::int AS cnt FROM activity_logs');
    if (existingLogs.rows[0].cnt === 0) {
      await client.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, details)
         VALUES
         ($1, 'SYSTEM_SEEDED', 'system', 'Initialized My College departments, courses, faculty, students, notices, and academic records.'),
         ($1, 'RESULTS_PUBLISHED', 'results', 'Published Midterm Examination 2026 results for B.Tech Computer Science Semester 3.'),
         ($1, 'NOTICE_CREATED', 'notices', 'Published Spring 2027 Admissions announcement for all users.')`,
        [adminId]
      );
    }
  });

  console.log('Database seeded successfully.');
  console.log(`Admin login: ${adminEmail}`);
  console.log('Demo Faculty login: sarah.jenkins@mycollege.edu (and arthur.pendelton@mycollege.edu)');
  console.log('Demo Student login: aarav.patel@mycollege.edu (and sophia.chen@mycollege.edu)');
}

seedDatabase()
  .catch((err) => {
    console.error('Failed to seed database:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
