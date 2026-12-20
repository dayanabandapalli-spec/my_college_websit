const bcrypt = require('bcrypt');
const { query, withTransaction } = require('../config/db');
const {
  computeGrade,
  generateStudentCode,
  generateHallTicket,
  generateEmployeeCode,
  logActivity,
  safeFeeStatus,
} = require('../utils/helpers');

const SALT_ROUNDS = 10;

// ─── DASHBOARD & ANALYTICS ───────────────────────────────────────────────────
exports.getDashboard = async (_req, res, next) => {
  try {
    const [countsRes, attRes, feeRes, deptStatsRes, examPerfRes, recentLogsRes, feeMonthlyRes] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM student_profiles) AS total_students,
          (SELECT COUNT(*)::int FROM faculty_profiles) AS total_faculty,
          (SELECT COUNT(*)::int FROM departments) AS total_departments,
          (SELECT COUNT(*)::int FROM courses) AS total_courses,
          (SELECT COUNT(*)::int FROM subjects) AS total_subjects,
          (SELECT COUNT(*)::int FROM notices WHERE is_published = TRUE) AS active_notices,
          (SELECT COUNT(*)::int FROM admission_applications WHERE status = 'submitted') AS pending_applications
      `),
      query(`
        SELECT COUNT(*)::int AS total,
               COUNT(*) FILTER (WHERE status = 'present')::int AS present,
               COUNT(*) FILTER (WHERE status = 'absent')::int AS absent,
               COUNT(*) FILTER (WHERE status = 'late')::int AS late,
               COUNT(*) FILTER (WHERE status = 'excused')::int AS excused
        FROM attendance
      `),
      query(`
        SELECT COALESCE(SUM(total_amount), 0)::numeric AS total_expected,
               COALESCE(SUM(paid_amount), 0)::numeric AS total_collected
        FROM fees
      `),
      query(`
        SELECT d.code, d.name,
               (SELECT COUNT(*)::int FROM student_profiles sp WHERE sp.department_id = d.id) AS students,
               (SELECT COUNT(*)::int FROM faculty_profiles fp WHERE fp.department_id = d.id) AS faculty,
               (SELECT COUNT(*)::int FROM courses c WHERE c.department_id = d.id) AS courses
        FROM departments d ORDER BY students DESC, d.name ASC
      `),
      query(`
        SELECT s.code, s.name,
               ROUND(AVG((r.marks_obtained / NULLIF(r.max_marks, 0)) * 100), 1)::numeric AS avg_score
        FROM results r JOIN subjects s ON s.id = r.subject_id
        GROUP BY s.code, s.name ORDER BY avg_score DESC LIMIT 6
      `),
      query(`
        SELECT al.*, u.full_name AS actor_name, u.role AS actor_role
        FROM activity_logs al LEFT JOIN users u ON u.id = al.user_id
        ORDER BY al.created_at DESC LIMIT 10
      `),
      query(`
        SELECT TO_CHAR(paid_at, 'Mon') AS month, SUM(amount)::numeric AS collected
        FROM fee_payments
        GROUP BY TO_CHAR(paid_at, 'Mon'), DATE_TRUNC('month', paid_at)
        ORDER BY DATE_TRUNC('month', paid_at) ASC LIMIT 6
      `),
    ]);

    const att = attRes.rows[0];
    const attPct = att.total > 0 ? Math.round(((att.present + att.late + att.excused) / att.total) * 1000) / 10 : 0;
    const totalExpected = Number(feeRes.rows[0].total_expected);
    const totalCollected = Number(feeRes.rows[0].total_collected);

    return res.json({
      stats: {
        ...countsRes.rows[0],
        attendance_percentage: attPct,
        total_fees_expected: totalExpected,
        total_fees_collected: totalCollected,
        total_fees_pending: Math.max(0, totalExpected - totalCollected),
      },
      attendanceBreakdown: [
        { name: 'Present', value: att.present, color: '#10b981' },
        { name: 'Late', value: att.late, color: '#f59e0b' },
        { name: 'Excused', value: att.excused, color: '#3b82f6' },
        { name: 'Absent', value: att.absent, color: '#ef4444' },
      ],
      departmentDistribution: deptStatsRes.rows,
      examPerformance: examPerfRes.rows.map((r) => ({ ...r, avg_score: Number(r.avg_score || 0) })),
      feeCollectionTrend: feeMonthlyRes.rows.map((r) => ({ month: r.month, collected: Number(r.collected || 0) })),
      recentActivities: recentLogsRes.rows,
    });
  } catch (err) {
    return next(err);
  }
};

// ─── STUDENT MANAGEMENT ──────────────────────────────────────────────────────
exports.listStudents = async (req, res, next) => {
  try {
    const { search, departmentId, courseId, year } = req.query;
    const conditions = ['1=1'];
    const params = [];
    if (search) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR sp.hall_ticket_no ILIKE $${params.length} OR sp.student_code ILIKE $${params.length})`);
    }
    if (departmentId) {
      params.push(Number(departmentId));
      conditions.push(`sp.department_id = $${params.length}`);
    }
    if (courseId) {
      params.push(Number(courseId));
      conditions.push(`sp.course_id = $${params.length}`);
    }
    if (year) {
      params.push(Number(year));
      conditions.push(`sp.current_year = $${params.length}`);
    }

    const { rows } = await query(
      `SELECT sp.*, u.full_name, u.email, u.phone, u.avatar_url, u.is_active, u.last_login_at,
              d.name AS department_name, c.name AS course_name
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN departments d ON d.id = sp.department_id
       LEFT JOIN courses c ON c.id = sp.course_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY sp.created_at DESC`,
      params
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.createStudent = async (req, res, next) => {
  try {
    const {
      full_name, email, password, phone, hall_ticket_no, department_id, course_id,
      branch, academic_year, current_year, current_semester, section, guardian_name, guardian_phone, address,
    } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    const pwd = password && password.length >= 8 ? password : 'College@2026';
    const passwordHash = await bcrypt.hash(pwd, SALT_ROUNDS);

    const created = await withTransaction(async (client) => {
      const uRes = await client.query(
        `INSERT INTO users (full_name, email, password_hash, role, phone) VALUES ($1,$2,$3,'student',$4) RETURNING id`,
        [full_name.trim(), normalizedEmail, passwordHash, phone || null]
      );
      const userId = uRes.rows[0].id;
      let deptCode = 'GEN';
      if (department_id) {
        const dRes = await client.query('SELECT code FROM departments WHERE id = $1', [Number(department_id)]);
        if (dRes.rows.length) deptCode = dRes.rows[0].code;
      }
      const spRes = await client.query(
        `INSERT INTO student_profiles (user_id, student_code, hall_ticket_no, department_id, course_id, branch, academic_year, current_year, current_semester, section, guardian_name, guardian_phone, address)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
        [
          userId,
          generateStudentCode(),
          (hall_ticket_no || '').trim() || generateHallTicket(deptCode),
          department_id || null,
          course_id || null,
          branch || null,
          academic_year || '2026-2027',
          Number(current_year || 1),
          Number(current_semester || 1),
          section || 'A',
          guardian_name || null,
          guardian_phone || null,
          address || null,
        ]
      );
      if (course_id) {
        await client.query(
          `INSERT INTO enrollments (student_id, subject_id, academic_year, status)
           SELECT $1, id, $2, 'enrolled' FROM subjects WHERE course_id = $3
           ON CONFLICT DO NOTHING`,
          [spRes.rows[0].id, academic_year || '2026-2027', Number(course_id)]
        );
      }
      return spRes.rows[0];
    });

    await logActivity(req.user.id, 'STUDENT_CREATED', 'student_profiles', created.id, `Added student ${full_name} (${created.hall_ticket_no}).`);
    return res.status(201).json({ message: 'Student added successfully.', student: created });
  } catch (err) {
    return next(err);
  }
};

exports.updateStudent = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { full_name, email, phone, is_active, department_id, course_id, branch, current_year, current_semester, section, hall_ticket_no, guardian_name, guardian_phone, address, reset_password } = req.body;

    const existing = await query('SELECT user_id FROM student_profiles WHERE id = $1', [id]);
    if (existing.rows.length === 0) return res.status(404).json({ message: 'Student not found.' });
    const userId = existing.rows[0].user_id;

    await withTransaction(async (client) => {
      await client.query(
        `UPDATE users SET full_name = COALESCE($1, full_name), email = COALESCE($2, email),
                          phone = COALESCE($3, phone), is_active = COALESCE($4, is_active)
         WHERE id = $5`,
        [full_name?.trim() || null, email?.trim().toLowerCase() || null, phone ?? null, is_active ?? null, userId]
      );
      if (reset_password && reset_password.length >= 8) {
        const hash = await bcrypt.hash(reset_password, SALT_ROUNDS);
        await client.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, userId]);
      }
      await client.query(
        `UPDATE student_profiles
         SET department_id = COALESCE($1, department_id),
             course_id = COALESCE($2, course_id),
             branch = COALESCE($3, branch),
             current_year = COALESCE($4, current_year),
             current_semester = COALESCE($5, current_semester),
             section = COALESCE($6, section),
             hall_ticket_no = COALESCE($7, hall_ticket_no),
             guardian_name = COALESCE($8, guardian_name),
             guardian_phone = COALESCE($9, guardian_phone),
             address = COALESCE($10, address)
         WHERE id = $11`,
        [department_id || null, course_id || null, branch ?? null, current_year ? Number(current_year) : null, current_semester ? Number(current_semester) : null, section ?? null, hall_ticket_no ?? null, guardian_name ?? null, guardian_phone ?? null, address ?? null, id]
      );
    });

    await logActivity(req.user.id, 'STUDENT_UPDATED', 'student_profiles', id, `Updated student record #${id}.`);
    return res.json({ message: 'Student updated successfully.' });
  } catch (err) {
    return next(err);
  }
};

exports.deleteStudent = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await query('SELECT user_id FROM student_profiles WHERE id = $1', [id]);
    if (existing.rows.length === 0) return res.status(404).json({ message: 'Student not found.' });
    await query('DELETE FROM users WHERE id = $1', [existing.rows[0].user_id]);
    await logActivity(req.user.id, 'STUDENT_DELETED', 'student_profiles', id, `Deleted student record #${id}.`);
    return res.json({ message: 'Student deleted successfully.' });
  } catch (err) {
    return next(err);
  }
};

// ─── FACULTY MANAGEMENT ──────────────────────────────────────────────────────
exports.listFaculty = async (req, res, next) => {
  try {
    const { search, departmentId } = req.query;
    const conditions = ['1=1'];
    const params = [];
    if (search) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR fp.employee_code ILIKE $${params.length})`);
    }
    if (departmentId) {
      params.push(Number(departmentId));
      conditions.push(`fp.department_id = $${params.length}`);
    }

    const { rows } = await query(
      `SELECT fp.*, u.full_name, u.email, u.phone, u.avatar_url, u.is_active,
              d.name AS department_name,
              (SELECT COUNT(*)::int FROM subjects s WHERE s.faculty_id = fp.id) AS assigned_subjects_count
       FROM faculty_profiles fp
       JOIN users u ON u.id = fp.user_id
       LEFT JOIN departments d ON d.id = fp.department_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY u.full_name ASC`,
      params
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.createFaculty = async (req, res, next) => {
  try {
    const { full_name, email, password, phone, department_id, designation, qualification, specialization, experience_years, office_room, office_hours, bio } = req.body;
    const pwd = password && password.length >= 8 ? password : 'College@2026';
    const passwordHash = await bcrypt.hash(pwd, SALT_ROUNDS);

    const created = await withTransaction(async (client) => {
      const uRes = await client.query(
        `INSERT INTO users (full_name, email, password_hash, role, phone) VALUES ($1,$2,$3,'faculty',$4) RETURNING id`,
        [full_name.trim(), email.trim().toLowerCase(), passwordHash, phone || null]
      );
      const fpRes = await client.query(
        `INSERT INTO faculty_profiles (user_id, employee_code, department_id, designation, qualification, specialization, experience_years, office_room, office_hours, bio)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
        [uRes.rows[0].id, generateEmployeeCode(), department_id || null, designation || 'Assistant Professor', qualification || null, specialization || null, Number(experience_years || 0), office_room || null, office_hours || null, bio || null]
      );
      return fpRes.rows[0];
    });

    await logActivity(req.user.id, 'FACULTY_CREATED', 'faculty_profiles', created.id, `Added faculty member ${full_name}.`);
    return res.status(201).json({ message: 'Faculty member added successfully.', faculty: created });
  } catch (err) {
    return next(err);
  }
};

exports.updateFaculty = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { full_name, email, phone, is_active, department_id, designation, qualification, specialization, experience_years, office_room, office_hours, bio, reset_password } = req.body;
    const existing = await query('SELECT user_id FROM faculty_profiles WHERE id = $1', [id]);
    if (existing.rows.length === 0) return res.status(404).json({ message: 'Faculty member not found.' });
    const userId = existing.rows[0].user_id;

    await withTransaction(async (client) => {
      await client.query(
        `UPDATE users SET full_name = COALESCE($1, full_name), email = COALESCE($2, email),
                          phone = COALESCE($3, phone), is_active = COALESCE($4, is_active) WHERE id = $5`,
        [full_name?.trim() || null, email?.trim().toLowerCase() || null, phone ?? null, is_active ?? null, userId]
      );
      if (reset_password && reset_password.length >= 8) {
        const hash = await bcrypt.hash(reset_password, SALT_ROUNDS);
        await client.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, userId]);
      }
      await client.query(
        `UPDATE faculty_profiles
         SET department_id = COALESCE($1, department_id),
             designation = COALESCE($2, designation),
             qualification = COALESCE($3, qualification),
             specialization = COALESCE($4, specialization),
             experience_years = COALESCE($5, experience_years),
             office_room = COALESCE($6, office_room),
             office_hours = COALESCE($7, office_hours),
             bio = COALESCE($8, bio)
         WHERE id = $9`,
        [department_id || null, designation ?? null, qualification ?? null, specialization ?? null, experience_years !== undefined ? Number(experience_years) : null, office_room ?? null, office_hours ?? null, bio ?? null, id]
      );
    });

    await logActivity(req.user.id, 'FACULTY_UPDATED', 'faculty_profiles', id, `Updated faculty record #${id}.`);
    return res.json({ message: 'Faculty member updated successfully.' });
  } catch (err) {
    return next(err);
  }
};

exports.deleteFaculty = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await query('SELECT user_id FROM faculty_profiles WHERE id = $1', [id]);
    if (existing.rows.length === 0) return res.status(404).json({ message: 'Faculty member not found.' });
    await query('DELETE FROM users WHERE id = $1', [existing.rows[0].user_id]);
    await logActivity(req.user.id, 'FACULTY_DELETED', 'faculty_profiles', id, `Deleted faculty record #${id}.`);
    return res.json({ message: 'Faculty member deleted successfully.' });
  } catch (err) {
    return next(err);
  }
};

// ─── DEPARTMENTS CRUD ────────────────────────────────────────────────────────
exports.listDepartments = async (_req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT d.*,
        (SELECT COUNT(*)::int FROM courses c WHERE c.department_id = d.id) AS course_count,
        (SELECT COUNT(*)::int FROM faculty_profiles fp WHERE fp.department_id = d.id) AS faculty_count,
        (SELECT COUNT(*)::int FROM student_profiles sp WHERE sp.department_id = d.id) AS student_count
      FROM departments d ORDER BY d.name ASC
    `);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.createDepartment = async (req, res, next) => {
  try {
    const { code, name, description, head_name, building, email, phone, established_year } = req.body;
    const { rows } = await query(
      `INSERT INTO departments (code, name, description, head_name, building, email, phone, established_year)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [code.trim().toUpperCase(), name.trim(), description || null, head_name || null, building || null, email || null, phone || null, established_year ? Number(established_year) : null]
    );
    await logActivity(req.user.id, 'DEPARTMENT_CREATED', 'departments', rows[0].id, `Created department ${name}.`);
    return res.status(201).json({ message: 'Department created.', department: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.updateDepartment = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { code, name, description, head_name, building, email, phone, established_year } = req.body;
    const { rows } = await query(
      `UPDATE departments
       SET code = COALESCE($1, code), name = COALESCE($2, name), description = COALESCE($3, description),
           head_name = COALESCE($4, head_name), building = COALESCE($5, building),
           email = COALESCE($6, email), phone = COALESCE($7, phone), established_year = COALESCE($8, established_year)
       WHERE id = $9 RETURNING *`,
      [code?.trim().toUpperCase() || null, name?.trim() || null, description ?? null, head_name ?? null, building ?? null, email ?? null, phone ?? null, established_year ? Number(established_year) : null, id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Department not found.' });
    return res.json({ message: 'Department updated.', department: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.deleteDepartment = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await query('DELETE FROM departments WHERE id = $1', [id]);
    await logActivity(req.user.id, 'DEPARTMENT_DELETED', 'departments', id, `Deleted department #${id}.`);
    return res.json({ message: 'Department deleted.' });
  } catch (err) {
    return next(err);
  }
};

// ─── COURSES CRUD ────────────────────────────────────────────────────────────
exports.listCourses = async (_req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT c.*, d.name AS department_name,
             (SELECT COUNT(*)::int FROM subjects s WHERE s.course_id = c.id) AS subject_count,
             (SELECT COUNT(*)::int FROM student_profiles sp WHERE sp.course_id = c.id) AS student_count
      FROM courses c JOIN departments d ON d.id = c.department_id
      ORDER BY c.name ASC
    `);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.createCourse = async (req, res, next) => {
  try {
    const { department_id, code, name, degree_level, duration_years, total_semesters, intake_capacity, annual_fee, description, eligibility } = req.body;
    const { rows } = await query(
      `INSERT INTO courses (department_id, code, name, degree_level, duration_years, total_semesters, intake_capacity, annual_fee, description, eligibility)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [Number(department_id), code.trim().toUpperCase(), name.trim(), degree_level || 'Undergraduate', Number(duration_years), Number(total_semesters || Number(duration_years) * 2), Number(intake_capacity || 60), Number(annual_fee || 0), description || null, eligibility || null]
    );
    await logActivity(req.user.id, 'COURSE_CREATED', 'courses', rows[0].id, `Created course ${name}.`);
    return res.status(201).json({ message: 'Course created.', course: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.updateCourse = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { department_id, code, name, degree_level, duration_years, total_semesters, intake_capacity, annual_fee, description, eligibility, is_active } = req.body;
    const { rows } = await query(
      `UPDATE courses
       SET department_id = COALESCE($1, department_id), code = COALESCE($2, code), name = COALESCE($3, name),
           degree_level = COALESCE($4, degree_level), duration_years = COALESCE($5, duration_years),
           total_semesters = COALESCE($6, total_semesters), intake_capacity = COALESCE($7, intake_capacity),
           annual_fee = COALESCE($8, annual_fee), description = COALESCE($9, description),
           eligibility = COALESCE($10, eligibility), is_active = COALESCE($11, is_active)
       WHERE id = $12 RETURNING *`,
      [department_id ? Number(department_id) : null, code?.trim().toUpperCase() || null, name?.trim() || null, degree_level ?? null, duration_years ? Number(duration_years) : null, total_semesters ? Number(total_semesters) : null, intake_capacity ? Number(intake_capacity) : null, annual_fee !== undefined ? Number(annual_fee) : null, description ?? null, eligibility ?? null, is_active ?? null, id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Course not found.' });
    return res.json({ message: 'Course updated.', course: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.deleteCourse = async (req, res, next) => {
  try {
    await query('DELETE FROM courses WHERE id = $1', [Number(req.params.id)]);
    return res.json({ message: 'Course deleted.' });
  } catch (err) {
    return next(err);
  }
};

// ─── SUBJECTS CRUD ───────────────────────────────────────────────────────────
exports.listSubjects = async (_req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT s.*, c.name AS course_name, d.name AS department_name, u.full_name AS faculty_name,
             (SELECT COUNT(*)::int FROM enrollments e WHERE e.subject_id = s.id) AS student_count
      FROM subjects s
      JOIN courses c ON c.id = s.course_id
      LEFT JOIN departments d ON d.id = s.department_id
      LEFT JOIN faculty_profiles fp ON fp.id = s.faculty_id
      LEFT JOIN users u ON u.id = fp.user_id
      ORDER BY s.code ASC
    `);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.createSubject = async (req, res, next) => {
  try {
    const { course_id, department_id, faculty_id, code, name, semester, section, credits, subject_type, description } = req.body;
    const { rows } = await query(
      `INSERT INTO subjects (course_id, department_id, faculty_id, code, name, semester, section, credits, subject_type, description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [Number(course_id), department_id || null, faculty_id || null, code.trim().toUpperCase(), name.trim(), Number(semester || 1), section || 'A', Number(credits || 3), subject_type || 'Core', description || null]
    );
    return res.status(201).json({ message: 'Subject created.', subject: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.updateSubject = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { course_id, department_id, faculty_id, code, name, semester, section, credits, subject_type, description } = req.body;
    const { rows } = await query(
      `UPDATE subjects
       SET course_id = COALESCE($1, course_id), department_id = $2, faculty_id = $3,
           code = COALESCE($4, code), name = COALESCE($5, name), semester = COALESCE($6, semester),
           section = COALESCE($7, section), credits = COALESCE($8, credits),
           subject_type = COALESCE($9, subject_type), description = COALESCE($10, description)
       WHERE id = $11 RETURNING *`,
      [course_id ? Number(course_id) : null, department_id || null, faculty_id || null, code?.trim().toUpperCase() || null, name?.trim() || null, semester ? Number(semester) : null, section ?? null, credits ? Number(credits) : null, subject_type ?? null, description ?? null, id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Subject not found.' });
    return res.json({ message: 'Subject updated.', subject: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.deleteSubject = async (req, res, next) => {
  try {
    await query('DELETE FROM subjects WHERE id = $1', [Number(req.params.id)]);
    return res.json({ message: 'Subject deleted.' });
  } catch (err) {
    return next(err);
  }
};

// ─── ATTENDANCE ──────────────────────────────────────────────────────────────
exports.listAttendance = async (req, res, next) => {
  try {
    const { departmentId, courseId, subjectId, date } = req.query;
    const conditions = ['1=1'];
    const params = [];
    if (departmentId) { params.push(Number(departmentId)); conditions.push(`sp.department_id = $${params.length}`); }
    if (courseId) { params.push(Number(courseId)); conditions.push(`sp.course_id = $${params.length}`); }
    if (subjectId) { params.push(Number(subjectId)); conditions.push(`a.subject_id = $${params.length}`); }
    if (date) { params.push(date); conditions.push(`a.attendance_date = $${params.length}`); }

    const { rows } = await query(
      `SELECT a.*, u.full_name AS student_name, sp.hall_ticket_no,
              s.code AS subject_code, s.name AS subject_name, d.name AS department_name
       FROM attendance a
       JOIN student_profiles sp ON sp.id = a.student_id
       JOIN users u ON u.id = sp.user_id
       JOIN subjects s ON s.id = a.subject_id
       LEFT JOIN departments d ON d.id = sp.department_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY a.attendance_date DESC, u.full_name ASC
       LIMIT 200`,
      params
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

// ─── EXAMINATIONS & RESULTS ──────────────────────────────────────────────────
exports.listExaminations = async (_req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT e.*, c.name AS course_name, s.code AS subject_code, s.name AS subject_name,
             (SELECT COUNT(*)::int FROM results r WHERE r.examination_id = e.id) AS results_count
      FROM examinations e
      JOIN courses c ON c.id = e.course_id
      LEFT JOIN subjects s ON s.id = e.subject_id
      ORDER BY e.exam_date DESC
    `);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.createExamination = async (req, res, next) => {
  try {
    const { name, exam_type, course_id, subject_id, semester, academic_year, exam_date, start_time, end_time, room, max_marks, passing_marks } = req.body;
    const { rows } = await query(
      `INSERT INTO examinations (name, exam_type, course_id, subject_id, semester, academic_year, exam_date, start_time, end_time, room, max_marks, passing_marks)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [name.trim(), exam_type || 'Midterm', Number(course_id), subject_id || null, Number(semester || 1), academic_year || '2026-2027', exam_date, start_time || null, end_time || null, room || null, Number(max_marks || 100), Number(passing_marks || 40)]
    );
    await logActivity(req.user.id, 'EXAM_CREATED', 'examinations', rows[0].id, `Scheduled exam: ${name}.`);
    return res.status(201).json({ message: 'Examination scheduled.', examination: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.deleteExamination = async (req, res, next) => {
  try {
    await query('DELETE FROM examinations WHERE id = $1', [Number(req.params.id)]);
    return res.json({ message: 'Examination deleted.' });
  } catch (err) {
    return next(err);
  }
};

exports.publishExaminationResults = async (req, res, next) => {
  try {
    const examId = Number(req.params.id);
    await withTransaction(async (client) => {
      await client.query('UPDATE examinations SET is_published = TRUE WHERE id = $1', [examId]);
      await client.query(`UPDATE results SET status = 'published' WHERE examination_id = $1`, [examId]);
    });
    await logActivity(req.user.id, 'RESULTS_PUBLISHED', 'examinations', examId, `Published results for examination #${examId}.`);
    return res.json({ message: 'Examination results published to students!' });
  } catch (err) {
    return next(err);
  }
};

exports.listAllResults = async (req, res, next) => {
  try {
    const { examId } = req.query;
    const params = [];
    let where = '1=1';
    if (examId) { params.push(Number(examId)); where = `r.examination_id = $1`; }
    const { rows } = await query(
      `SELECT r.*, u.full_name AS student_name, sp.hall_ticket_no,
              e.name AS exam_name, e.exam_type, s.code AS subject_code, s.name AS subject_name
       FROM results r
       JOIN student_profiles sp ON sp.id = r.student_id
       JOIN users u ON u.id = sp.user_id
       JOIN examinations e ON e.id = r.examination_id
       JOIN subjects s ON s.id = r.subject_id
       WHERE ${where}
       ORDER BY e.exam_date DESC, u.full_name ASC`,
      params
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

// ─── TIMETABLE CRUD ──────────────────────────────────────────────────────────
exports.listTimetable = async (_req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT t.*, c.name AS course_name, s.code AS subject_code, s.name AS subject_name, u.full_name AS faculty_name
      FROM timetable t
      JOIN courses c ON c.id = t.course_id
      JOIN subjects s ON s.id = t.subject_id
      LEFT JOIN faculty_profiles fp ON fp.id = t.faculty_id
      LEFT JOIN users u ON u.id = fp.user_id
      ORDER BY
        CASE t.day_of_week
          WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3
          WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 ELSE 6
        END, t.start_time ASC
    `);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.createTimetableSlot = async (req, res, next) => {
  try {
    const { course_id, subject_id, faculty_id, semester, section, day_of_week, start_time, end_time, room } = req.body;
    const { rows } = await query(
      `INSERT INTO timetable (course_id, subject_id, faculty_id, semester, section, day_of_week, start_time, end_time, room)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [Number(course_id), Number(subject_id), faculty_id || null, Number(semester || 1), section || 'A', day_of_week, start_time, end_time, room.trim()]
    );
    return res.status(201).json({ message: 'Timetable slot added.', slot: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.deleteTimetableSlot = async (req, res, next) => {
  try {
    await query('DELETE FROM timetable WHERE id = $1', [Number(req.params.id)]);
    return res.json({ message: 'Timetable slot removed.' });
  } catch (err) {
    return next(err);
  }
};

// ─── ASSIGNMENTS OVERVIEW ────────────────────────────────────────────────────
exports.listAllAssignments = async (_req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT a.*, s.code AS subject_code, s.name AS subject_name, u.full_name AS faculty_name,
             (SELECT COUNT(*)::int FROM assignment_submissions sub WHERE sub.assignment_id = a.id) AS submission_count
      FROM assignments a
      JOIN subjects s ON s.id = a.subject_id
      LEFT JOIN faculty_profiles fp ON fp.id = a.faculty_id
      LEFT JOIN users u ON u.id = fp.user_id
      ORDER BY a.due_date DESC
    `);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.deleteAssignment = async (req, res, next) => {
  try {
    await query('DELETE FROM assignments WHERE id = $1', [Number(req.params.id)]);
    return res.json({ message: 'Assignment deleted.' });
  } catch (err) {
    return next(err);
  }
};

// ─── FEE MANAGEMENT ──────────────────────────────────────────────────────────
exports.listFees = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const conditions = ['1=1'];
    const params = [];
    if (status && status !== 'all') { params.push(status); conditions.push(`f.status = $${params.length}`); }
    if (search) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(u.full_name ILIKE $${params.length} OR sp.hall_ticket_no ILIKE $${params.length} OR f.title ILIKE $${params.length})`);
    }
    const { rows } = await query(
      `SELECT f.*, u.full_name AS student_name, sp.hall_ticket_no, c.name AS course_name
       FROM fees f
       JOIN student_profiles sp ON sp.id = f.student_id
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN courses c ON c.id = f.course_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY f.due_date DESC`,
      params
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.createFee = async (req, res, next) => {
  try {
    const { student_id, course_id, title, academic_year, semester, total_amount, paid_amount, due_date, description } = req.body;
    const total = Number(total_amount);
    const paid = Number(paid_amount || 0);
    const status = safeFeeStatus(total, paid, due_date);
    const { rows } = await query(
      `INSERT INTO fees (student_id, course_id, title, academic_year, semester, total_amount, paid_amount, due_date, status, description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [Number(student_id), course_id || null, title.trim(), academic_year || '2026-2027', semester ? Number(semester) : null, total, paid, due_date, status, description || null]
    );
    await logActivity(req.user.id, 'FEE_CREATED', 'fees', rows[0].id, `Created fee invoice: ${title}.`);
    return res.status(201).json({ message: 'Fee record created.', fee: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.recordFeePayment = async (req, res, next) => {
  try {
    const feeId = Number(req.params.id);
    const { amount, payment_method, transaction_ref, notes } = req.body;
    const payAmt = Number(amount);
    if (!payAmt || payAmt <= 0) return res.status(400).json({ message: 'Payment amount must be greater than 0.' });

    const updated = await withTransaction(async (client) => {
      const fRes = await client.query('SELECT * FROM fees WHERE id = $1 FOR UPDATE', [feeId]);
      if (fRes.rows.length === 0) throw Object.assign(new Error('Fee record not found.'), { statusCode: 404 });
      const fee = fRes.rows[0];
      const newPaid = Number(fee.paid_amount) + payAmt;
      const newStatus = safeFeeStatus(fee.total_amount, newPaid, fee.due_date);

      await client.query(
        `INSERT INTO fee_payments (fee_id, student_id, amount, payment_method, transaction_ref, notes, recorded_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [feeId, fee.student_id, payAmt, payment_method || 'Online', transaction_ref || `TXN-${Date.now()}`, notes || null, req.user.id]
      );
      const uRes = await client.query(
        'UPDATE fees SET paid_amount = $1, status = $2 WHERE id = $3 RETURNING *',
        [newPaid, newStatus, feeId]
      );
      return uRes.rows[0];
    });

    await logActivity(req.user.id, 'FEE_PAYMENT_RECORDED', 'fees', feeId, `Recorded payment of $${payAmt} on fee #${feeId}.`);
    return res.json({ message: 'Payment recorded successfully.', fee: updated });
  } catch (err) {
    return next(err);
  }
};

exports.deleteFee = async (req, res, next) => {
  try {
    await query('DELETE FROM fees WHERE id = $1', [Number(req.params.id)]);
    return res.json({ message: 'Fee record deleted.' });
  } catch (err) {
    return next(err);
  }
};

// ─── NOTICES CRUD ────────────────────────────────────────────────────────────
exports.listNotices = async (_req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT n.*, u.full_name AS author_name
      FROM notices n LEFT JOIN users u ON u.id = n.author_id
      ORDER BY n.is_pinned DESC, n.created_at DESC
    `);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.createNotice = async (req, res, next) => {
  try {
    const { title, content, category, target_audience, is_published, is_pinned } = req.body;
    const { rows } = await query(
      `INSERT INTO notices (title, content, category, target_audience, is_published, is_pinned, author_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [title.trim(), content.trim(), category || 'General', target_audience || 'all', is_published ?? true, is_pinned ?? false, req.user.id]
    );
    await logActivity(req.user.id, 'NOTICE_CREATED', 'notices', rows[0].id, `Published notice: ${title}.`);
    return res.status(201).json({ message: 'Notice created.', notice: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.updateNotice = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { title, content, category, target_audience, is_published, is_pinned } = req.body;
    const { rows } = await query(
      `UPDATE notices
       SET title = COALESCE($1, title), content = COALESCE($2, content), category = COALESCE($3, category),
           target_audience = COALESCE($4, target_audience), is_published = COALESCE($5, is_published),
           is_pinned = COALESCE($6, is_pinned)
       WHERE id = $7 RETURNING *`,
      [title?.trim() || null, content?.trim() || null, category ?? null, target_audience ?? null, is_published ?? null, is_pinned ?? null, id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Notice not found.' });
    return res.json({ message: 'Notice updated.', notice: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.deleteNotice = async (req, res, next) => {
  try {
    await query('DELETE FROM notices WHERE id = $1', [Number(req.params.id)]);
    return res.json({ message: 'Notice deleted.' });
  } catch (err) {
    return next(err);
  }
};

// ─── REPORTS & INQUIRIES ─────────────────────────────────────────────────────
exports.getReports = async (_req, res, next) => {
  try {
    const [inquiries, applications, feeByDept, attByDept] = await Promise.all([
      query('SELECT * FROM contact_inquiries ORDER BY created_at DESC LIMIT 30'),
      query(`
        SELECT aa.*, c.name AS course_name
        FROM admission_applications aa LEFT JOIN courses c ON c.id = aa.course_id
        ORDER BY aa.created_at DESC LIMIT 30
      `),
      query(`
        SELECT d.name AS department,
               COALESCE(SUM(f.total_amount), 0)::numeric AS expected,
               COALESCE(SUM(f.paid_amount), 0)::numeric AS collected
        FROM departments d
        LEFT JOIN student_profiles sp ON sp.department_id = d.id
        LEFT JOIN fees f ON f.student_id = sp.id
        GROUP BY d.name ORDER BY expected DESC
      `),
      query(`
        SELECT d.name AS department,
               COALESCE(ROUND(100.0 * COUNT(a.id) FILTER (WHERE a.status IN ('present','late','excused')) / NULLIF(COUNT(a.id), 0), 1), 0) AS attendance_pct
        FROM departments d
        LEFT JOIN student_profiles sp ON sp.department_id = d.id
        LEFT JOIN attendance a ON a.student_id = sp.id
        GROUP BY d.name ORDER BY d.name ASC
      `),
    ]);

    return res.json({
      inquiries: inquiries.rows,
      applications: applications.rows,
      feeByDepartment: feeByDept.rows.map((r) => ({ ...r, expected: Number(r.expected), collected: Number(r.collected) })),
      attendanceByDepartment: attByDept.rows.map((r) => ({ ...r, attendance_pct: Number(r.attendance_pct) })),
    });
  } catch (err) {
    return next(err);
  }
};

exports.updateApplicationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['submitted', 'under_review', 'accepted', 'waitlisted', 'rejected'];
    if (!allowed.includes(status)) return res.status(400).json({ message: 'Invalid status.' });
    await query('UPDATE admission_applications SET status = $1 WHERE id = $2', [status, Number(req.params.id)]);
    return res.json({ message: 'Application status updated.' });
  } catch (err) {
    return next(err);
  }
};
