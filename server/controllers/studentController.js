const { query } = require('../config/db');

// Helper: Resolve student profile by user id or student_profile id
async function resolveStudentProfile(identifier) {
  const { rows } = await query(
    `SELECT sp.*, u.id AS user_id, u.full_name, u.email, u.phone, u.avatar_url, u.is_active,
            d.name AS department_name, d.code AS department_code,
            c.name AS course_name, c.code AS course_code, c.duration_years
     FROM student_profiles sp
     JOIN users u ON u.id = sp.user_id
     LEFT JOIN departments d ON d.id = sp.department_id
     LEFT JOIN courses c ON c.id = sp.course_id
     WHERE sp.id = $1 OR sp.user_id = $1
     LIMIT 1`,
    [Number(identifier)]
  );
  return rows[0] || null;
}

function canAccessStudent(reqUser, studentProfile) {
  if (!studentProfile) return false;
  if (reqUser.role === 'admin' || reqUser.role === 'faculty') return true;
  return reqUser.role === 'student' && reqUser.id === studentProfile.user_id;
}

exports.getStudents = async (req, res, next) => {
  try {
    const { search, departmentId, courseId } = req.query;
    const conditions = ['u.is_active = TRUE'];
    const params = [];

    if (search) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(u.full_name ILIKE $${params.length} OR sp.hall_ticket_no ILIKE $${params.length} OR sp.student_code ILIKE $${params.length} OR u.email ILIKE $${params.length})`);
    }
    if (departmentId) {
      params.push(departmentId);
      conditions.push(`sp.department_id = $${params.length}`);
    }
    if (courseId) {
      params.push(courseId);
      conditions.push(`sp.course_id = $${params.length}`);
    }

    // Faculty only see students enrolled in their assigned subjects
    if (req.user.role === 'faculty') {
      params.push(req.user.faculty_profile_id || -1);
      conditions.push(`EXISTS (
        SELECT 1 FROM enrollments e JOIN subjects s ON s.id = e.subject_id
        WHERE e.student_id = sp.id AND s.faculty_id = $${params.length}
      )`);
    }

    const { rows } = await query(
      `SELECT sp.id, sp.user_id, u.full_name, u.email, u.phone, u.avatar_url,
              sp.student_code, sp.hall_ticket_no, sp.branch, sp.academic_year,
              sp.current_year, sp.current_semester, sp.section,
              d.name AS department_name, c.name AS course_name
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN departments d ON d.id = sp.department_id
       LEFT JOIN courses c ON c.id = sp.course_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY u.full_name ASC`,
      params
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getStudentById = async (req, res, next) => {
  try {
    const profile = await resolveStudentProfile(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Student not found.' });
    if (!canAccessStudent(req.user, profile)) {
      return res.status(403).json({ message: 'Forbidden: You can only view your own student profile.' });
    }
    return res.json(profile);
  } catch (err) {
    return next(err);
  }
};

exports.updateStudent = async (req, res, next) => {
  try {
    const profile = await resolveStudentProfile(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Student not found.' });
    if (req.user.role !== 'admin' && req.user.id !== profile.user_id) {
      return res.status(403).json({ message: 'Forbidden: Cannot update another student profile.' });
    }

    const { phone, address, guardian_name, guardian_phone, bio, full_name, date_of_birth, gender, blood_group } = req.body;
    await query(
      `UPDATE users SET full_name = COALESCE($1, full_name), phone = COALESCE($2, phone) WHERE id = $3`,
      [full_name ? full_name.trim() : null, phone ?? null, profile.user_id]
    );
    await query(
      `UPDATE student_profiles
       SET address = COALESCE($1, address),
           guardian_name = COALESCE($2, guardian_name),
           guardian_phone = COALESCE($3, guardian_phone),
           bio = COALESCE($4, bio),
           date_of_birth = COALESCE($5, date_of_birth),
           gender = COALESCE($6, gender),
           blood_group = COALESCE($7, blood_group)
       WHERE id = $8`,
      [address ?? null, guardian_name ?? null, guardian_phone ?? null, bio ?? null, date_of_birth || null, gender ?? null, blood_group ?? null, profile.id]
    );
    const updated = await resolveStudentProfile(profile.id);
    return res.json({ message: 'Profile updated successfully.', student: updated });
  } catch (err) {
    return next(err);
  }
};

exports.getStudentDashboard = async (req, res, next) => {
  try {
    const profile = await resolveStudentProfile(req.user.student_profile_id || req.user.id);
    if (!profile) return res.status(404).json({ message: 'Student profile not found.' });

    const [attRes, resRes, asgnRes, feeRes, noticeRes, coursesRes, unreadRes] = await Promise.all([
      query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE status IN ('present', 'late', 'excused'))::int AS attended
         FROM attendance WHERE student_id = $1`,
        [profile.id]
      ),
      query(
        `SELECT r.id, r.marks_obtained, r.max_marks, r.grade, r.status, e.name AS exam_name,
                e.exam_type, e.exam_date, s.name AS subject_name, s.code AS subject_code
         FROM results r
         JOIN examinations e ON e.id = r.examination_id
         JOIN subjects s ON s.id = r.subject_id
         WHERE r.student_id = $1 AND r.status = 'published'
         ORDER BY e.exam_date DESC LIMIT 5`,
        [profile.id]
      ),
      query(
        `SELECT a.id, a.title, a.due_date, a.max_score, s.name AS subject_name, s.code AS subject_code,
                sub.id AS submission_id, sub.status AS submission_status, sub.score
         FROM assignments a
         JOIN subjects s ON s.id = a.subject_id
         JOIN enrollments en ON en.subject_id = s.id AND en.student_id = $1
         LEFT JOIN assignment_submissions sub ON sub.assignment_id = a.id AND sub.student_id = $1
         WHERE a.status = 'active'
         ORDER BY a.due_date ASC`,
        [profile.id]
      ),
      query(
        `SELECT COALESCE(SUM(total_amount), 0)::numeric AS total_fees,
                COALESCE(SUM(paid_amount), 0)::numeric AS total_paid
         FROM fees WHERE student_id = $1`,
        [profile.id]
      ),
      query(
        `SELECT id, title, content, category, is_pinned, created_at
         FROM notices
         WHERE is_published = TRUE AND target_audience IN ('all', 'students')
         ORDER BY is_pinned DESC, created_at DESC LIMIT 5`
      ),
      query(
        `SELECT s.id, s.code, s.name, s.credits, s.subject_type, u.full_name AS faculty_name
         FROM enrollments e
         JOIN subjects s ON s.id = e.subject_id
         LEFT JOIN faculty_profiles fp ON fp.id = s.faculty_id
         LEFT JOIN users u ON u.id = fp.user_id
         WHERE e.student_id = $1 AND e.status = 'enrolled'
         ORDER BY s.code ASC`,
        [profile.id]
      ),
      query(
        `SELECT COUNT(*)::int AS unread
         FROM messages m
         JOIN conversation_members cm ON cm.conversation_id = m.conversation_id AND cm.user_id = $1
         WHERE m.sender_id <> $1 AND m.is_read = FALSE`,
        [req.user.id]
      ),
    ]);

    const att = attRes.rows[0];
    const attendancePercentage = att.total > 0 ? Math.round((att.attended / att.total) * 1000) / 10 : 0;
    const totalFees = Number(feeRes.rows[0].total_fees);
    const totalPaid = Number(feeRes.rows[0].total_paid);
    const pendingFees = Math.max(0, totalFees - totalPaid);
    const pendingAssignments = asgnRes.rows.filter((a) => !a.submission_id).length;

    return res.json({
      profile,
      stats: {
        attendancePercentage,
        attendedClasses: att.attended,
        totalClasses: att.total,
        enrolledSubjects: coursesRes.rows.length,
        pendingAssignments,
        totalFees,
        totalPaid,
        pendingFees,
        feeStatus: totalFees === 0 ? 'clear' : pendingFees === 0 ? 'paid' : totalPaid > 0 ? 'partial' : 'pending',
        unreadMessages: unreadRes.rows[0].unread,
      },
      latestResults: resRes.rows,
      assignments: asgnRes.rows.slice(0, 6),
      notices: noticeRes.rows,
      courses: coursesRes.rows,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getStudentAttendance = async (req, res, next) => {
  try {
    const profile = await resolveStudentProfile(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Student not found.' });
    if (!canAccessStudent(req.user, profile)) return res.status(403).json({ message: 'Forbidden.' });

    const [summaryRes, recordsRes] = await Promise.all([
      query(
        `SELECT s.id AS subject_id, s.code, s.name AS subject_name,
                COUNT(a.id)::int AS total_classes,
                COUNT(a.id) FILTER (WHERE a.status IN ('present', 'late', 'excused'))::int AS attended_classes,
                COUNT(a.id) FILTER (WHERE a.status = 'absent')::int AS absent_classes,
                COUNT(a.id) FILTER (WHERE a.status = 'late')::int AS late_classes
         FROM enrollments e
         JOIN subjects s ON s.id = e.subject_id
         LEFT JOIN attendance a ON a.subject_id = s.id AND a.student_id = $1
         WHERE e.student_id = $1
         GROUP BY s.id, s.code, s.name
         ORDER BY s.code ASC`,
        [profile.id]
      ),
      query(
        `SELECT a.id, a.attendance_date, a.status, a.remarks, s.code AS subject_code, s.name AS subject_name
         FROM attendance a
         JOIN subjects s ON s.id = a.subject_id
         WHERE a.student_id = $1
         ORDER BY a.attendance_date DESC, s.code ASC
         LIMIT 120`,
        [profile.id]
      ),
    ]);

    const subjects = summaryRes.rows.map((row) => ({
      ...row,
      percentage: row.total_classes > 0 ? Math.round((row.attended_classes / row.total_classes) * 1000) / 10 : 0,
    }));

    const overallTotal = subjects.reduce((acc, s) => acc + s.total_classes, 0);
    const overallAttended = subjects.reduce((acc, s) => acc + s.attended_classes, 0);
    const overallPercentage = overallTotal > 0 ? Math.round((overallAttended / overallTotal) * 1000) / 10 : 0;

    return res.json({ overallPercentage, overallTotal, overallAttended, subjects, records: recordsRes.rows });
  } catch (err) {
    return next(err);
  }
};

exports.getStudentResults = async (req, res, next) => {
  try {
    const profile = await resolveStudentProfile(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Student not found.' });
    if (!canAccessStudent(req.user, profile)) return res.status(403).json({ message: 'Forbidden.' });

    const statusClause = req.user.role === 'student' ? `AND r.status = 'published'` : '';
    const { rows } = await query(
      `SELECT r.*, e.name AS exam_name, e.exam_type, e.exam_date, e.semester, e.academic_year,
              e.passing_marks, s.code AS subject_code, s.name AS subject_name, s.credits
       FROM results r
       JOIN examinations e ON e.id = r.examination_id
       JOIN subjects s ON s.id = r.subject_id
       WHERE r.student_id = $1 ${statusClause}
       ORDER BY e.exam_date DESC, s.code ASC`,
      [profile.id]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getStudentCourses = async (req, res, next) => {
  try {
    const profile = await resolveStudentProfile(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Student not found.' });
    if (!canAccessStudent(req.user, profile)) return res.status(403).json({ message: 'Forbidden.' });

    const { rows } = await query(
      `SELECT e.id AS enrollment_id, e.academic_year, e.status,
              s.id AS subject_id, s.code, s.name, s.semester, s.section, s.credits, s.subject_type, s.description,
              u.full_name AS faculty_name, u.email AS faculty_email, fp.office_room, fp.office_hours,
              d.name AS department_name
       FROM enrollments e
       JOIN subjects s ON s.id = e.subject_id
       LEFT JOIN faculty_profiles fp ON fp.id = s.faculty_id
       LEFT JOIN users u ON u.id = fp.user_id
       LEFT JOIN departments d ON d.id = s.department_id
       WHERE e.student_id = $1
       ORDER BY s.semester ASC, s.code ASC`,
      [profile.id]
    );
    return res.json({ course: profile.course_name, branch: profile.branch, subjects: rows });
  } catch (err) {
    return next(err);
  }
};

exports.getStudentTimetable = async (req, res, next) => {
  try {
    const profile = await resolveStudentProfile(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Student not found.' });
    if (!canAccessStudent(req.user, profile)) return res.status(403).json({ message: 'Forbidden.' });

    const { rows } = await query(
      `SELECT t.*, s.code AS subject_code, s.name AS subject_name, u.full_name AS faculty_name
       FROM timetable t
       JOIN subjects s ON s.id = t.subject_id
       LEFT JOIN faculty_profiles fp ON fp.id = t.faculty_id
       LEFT JOIN users u ON u.id = fp.user_id
       WHERE t.course_id = $1 AND t.semester = $2 AND t.section = $3
       ORDER BY
         CASE t.day_of_week
           WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3
           WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 ELSE 6
         END, t.start_time ASC`,
      [profile.course_id, profile.current_semester, profile.section || 'A']
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getStudentAssignments = async (req, res, next) => {
  try {
    const profile = await resolveStudentProfile(req.user.student_profile_id || req.user.id);
    if (!profile) return res.status(404).json({ message: 'Student profile not found.' });

    const { rows } = await query(
      `SELECT a.*, s.code AS subject_code, s.name AS subject_name, u.full_name AS faculty_name,
              sub.id AS submission_id, sub.content AS submission_content, sub.file_url AS submission_file,
              sub.submitted_at, sub.score, sub.feedback, sub.status AS submission_status
       FROM assignments a
       JOIN subjects s ON s.id = a.subject_id
       JOIN enrollments e ON e.subject_id = s.id AND e.student_id = $1
       LEFT JOIN faculty_profiles fp ON fp.id = a.faculty_id
       LEFT JOIN users u ON u.id = fp.user_id
       LEFT JOIN assignment_submissions sub ON sub.assignment_id = a.id AND sub.student_id = $1
       WHERE a.status <> 'draft'
       ORDER BY a.due_date ASC`,
      [profile.id]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.submitAssignment = async (req, res, next) => {
  try {
    const assignmentId = Number(req.params.assignmentId);
    const profile = await resolveStudentProfile(req.user.student_profile_id || req.user.id);
    if (!profile) return res.status(404).json({ message: 'Student profile not found.' });

    const asgnCheck = await query(
      `SELECT a.id, a.due_date FROM assignments a
       JOIN enrollments e ON e.subject_id = a.subject_id AND e.student_id = $1
       WHERE a.id = $2`,
      [profile.id, assignmentId]
    );
    if (asgnCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Assignment not found or not enrolled in this subject.' });
    }

    const isLate = new Date() > new Date(asgnCheck.rows[0].due_date);
    const status = isLate ? 'late' : 'submitted';
    const content = (req.body.content || '').trim();
    const fileUrl = req.file ? `/uploads/${req.file.filename}` : null;

    if (!content && !fileUrl) {
      return res.status(400).json({ message: 'Please provide submission text or attach a file.' });
    }

    const { rows } = await query(
      `INSERT INTO assignment_submissions (assignment_id, student_id, content, file_url, status, submitted_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (assignment_id, student_id)
       DO UPDATE SET content = EXCLUDED.content,
                     file_url = COALESCE(EXCLUDED.file_url, assignment_submissions.file_url),
                     status = CASE WHEN assignment_submissions.status = 'graded' THEN 'graded' ELSE EXCLUDED.status END,
                     submitted_at = NOW()
       RETURNING *`,
      [assignmentId, profile.id, content || null, fileUrl, status]
    );

    return res.status(201).json({ message: 'Assignment submitted successfully!', submission: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.getStudentFees = async (req, res, next) => {
  try {
    const profile = await resolveStudentProfile(req.user.student_profile_id || req.user.id);
    if (!profile) return res.status(404).json({ message: 'Student profile not found.' });

    const [feesRes, paymentsRes] = await Promise.all([
      query(
        `SELECT f.*, c.name AS course_name
         FROM fees f
         LEFT JOIN courses c ON c.id = f.course_id
         WHERE f.student_id = $1
         ORDER BY f.due_date DESC`,
        [profile.id]
      ),
      query(
        `SELECT fp.*, f.title AS fee_title
         FROM fee_payments fp
         JOIN fees f ON f.id = fp.fee_id
         WHERE fp.student_id = $1
         ORDER BY fp.paid_at DESC`,
        [profile.id]
      ),
    ]);

    const total = feesRes.rows.reduce((s, r) => s + Number(r.total_amount), 0);
    const paid = feesRes.rows.reduce((s, r) => s + Number(r.paid_amount), 0);
    return res.json({
      summary: { total, paid, balance: Math.max(0, total - paid) },
      fees: feesRes.rows,
      payments: paymentsRes.rows,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getStudentNotices = async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT n.*, u.full_name AS author_name
       FROM notices n
       LEFT JOIN users u ON u.id = n.author_id
       WHERE n.is_published = TRUE AND n.target_audience IN ('all', 'students')
       ORDER BY n.is_pinned DESC, n.created_at DESC`
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};
