const { query, withTransaction } = require('../config/db');
const { computeGrade, logActivity } = require('../utils/helpers');

async function resolveFacultyProfile(identifier) {
  const { rows } = await query(
    `SELECT fp.*, u.id AS user_id, u.full_name, u.email, u.phone, u.avatar_url,
            d.name AS department_name
     FROM faculty_profiles fp
     JOIN users u ON u.id = fp.user_id
     LEFT JOIN departments d ON d.id = fp.department_id
     WHERE fp.id = $1 OR fp.user_id = $1
     LIMIT 1`,
    [Number(identifier)]
  );
  return rows[0] || null;
}

async function ownsSubject(facultyProfileId, subjectId) {
  const { rows } = await query(
    'SELECT id FROM subjects WHERE id = $1 AND faculty_id = $2',
    [Number(subjectId), facultyProfileId]
  );
  return rows.length > 0;
}

exports.getFacultyList = async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT fp.id, fp.user_id, u.full_name, u.email, u.phone, u.avatar_url,
              fp.employee_code, fp.designation, fp.qualification, fp.specialization,
              fp.experience_years, fp.office_room, fp.office_hours, d.name AS department_name
       FROM faculty_profiles fp
       JOIN users u ON u.id = fp.user_id
       LEFT JOIN departments d ON d.id = fp.department_id
       WHERE u.is_active = TRUE
       ORDER BY u.full_name ASC`
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getFacultyById = async (req, res, next) => {
  try {
    const profile = await resolveFacultyProfile(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Faculty member not found.' });
    return res.json(profile);
  } catch (err) {
    return next(err);
  }
};

exports.getFacultyClasses = async (req, res, next) => {
  try {
    const profile = await resolveFacultyProfile(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Faculty member not found.' });
    if (req.user.role === 'faculty' && req.user.faculty_profile_id !== profile.id) {
      return res.status(403).json({ message: 'Forbidden: You can only view your own assigned classes.' });
    }

    const { rows } = await query(
      `SELECT s.*, c.name AS course_name, c.code AS course_code, d.name AS department_name,
              (SELECT COUNT(*)::int FROM enrollments e WHERE e.subject_id = s.id AND e.status = 'enrolled') AS student_count
       FROM subjects s
       JOIN courses c ON c.id = s.course_id
       LEFT JOIN departments d ON d.id = s.department_id
       WHERE s.faculty_id = $1
       ORDER BY s.code ASC`,
      [profile.id]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getFacultyDashboard = async (req, res, next) => {
  try {
    const profile = await resolveFacultyProfile(req.user.faculty_profile_id || req.user.id);
    if (!profile) return res.status(404).json({ message: 'Faculty profile not found.' });

    const [subjectsRes, studentsRes, attStatsRes, asgnRes, noticeRes, unreadRes] = await Promise.all([
      query(
        `SELECT s.id, s.code, s.name, s.semester, s.section, s.credits, s.subject_type,
                c.name AS course_name,
                (SELECT COUNT(*)::int FROM enrollments e WHERE e.subject_id = s.id AND e.status = 'enrolled') AS student_count
         FROM subjects s
         JOIN courses c ON c.id = s.course_id
         WHERE s.faculty_id = $1
         ORDER BY s.code ASC`,
        [profile.id]
      ),
      query(
        `SELECT COUNT(DISTINCT e.student_id)::int AS total_students
         FROM enrollments e JOIN subjects s ON s.id = e.subject_id
         WHERE s.faculty_id = $1 AND e.status = 'enrolled'`,
        [profile.id]
      ),
      query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE status IN ('present', 'late', 'excused'))::int AS present_count
         FROM attendance a
         JOIN subjects s ON s.id = a.subject_id
         WHERE s.faculty_id = $1`,
        [profile.id]
      ),
      query(
        `SELECT a.id, a.title, a.due_date, a.status, s.code AS subject_code, s.name AS subject_name,
                (SELECT COUNT(*)::int FROM assignment_submissions sub WHERE sub.assignment_id = a.id) AS submission_count
         FROM assignments a
         JOIN subjects s ON s.id = a.subject_id
         WHERE s.faculty_id = $1
         ORDER BY a.due_date ASC LIMIT 6`,
        [profile.id]
      ),
      query(
        `SELECT id, title, content, category, is_pinned, created_at
         FROM notices
         WHERE is_published = TRUE AND target_audience IN ('all', 'faculty')
         ORDER BY is_pinned DESC, created_at DESC LIMIT 5`
      ),
      query(
        `SELECT COUNT(*)::int AS unread
         FROM messages m
         JOIN conversation_members cm ON cm.conversation_id = m.conversation_id AND cm.user_id = $1
         WHERE m.sender_id <> $1 AND m.is_read = FALSE`,
        [req.user.id]
      ),
    ]);

    const att = attStatsRes.rows[0];
    const avgAttendance = att.total > 0 ? Math.round((att.present_count / att.total) * 1000) / 10 : 0;

    return res.json({
      profile,
      stats: {
        assignedSubjects: subjectsRes.rows.length,
        totalStudents: studentsRes.rows[0].total_students,
        averageAttendance: avgAttendance,
        activeAssignments: asgnRes.rows.filter((a) => a.status === 'active').length,
        unreadMessages: unreadRes.rows[0].unread,
      },
      subjects: subjectsRes.rows,
      assignments: asgnRes.rows,
      notices: noticeRes.rows,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getAssignedStudents = async (req, res, next) => {
  try {
    const fpId = req.user.faculty_profile_id;
    const { subjectId, search } = req.query;
    const params = [fpId];
    const conditions = ['s.faculty_id = $1', `e.status = 'enrolled'`];

    if (subjectId) {
      params.push(Number(subjectId));
      conditions.push(`s.id = $${params.length}`);
    }
    if (search) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(u.full_name ILIKE $${params.length} OR sp.hall_ticket_no ILIKE $${params.length} OR sp.student_code ILIKE $${params.length})`);
    }

    const { rows } = await query(
      `SELECT DISTINCT sp.id, sp.user_id, u.full_name, u.email, u.phone, u.avatar_url,
              sp.student_code, sp.hall_ticket_no, sp.branch, sp.current_year, sp.current_semester, sp.section,
              c.name AS course_name, d.name AS department_name,
              s.id AS subject_id, s.code AS subject_code, s.name AS subject_name
       FROM enrollments e
       JOIN subjects s ON s.id = e.subject_id
       JOIN student_profiles sp ON sp.id = e.student_id
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN courses c ON c.id = sp.course_id
       LEFT JOIN departments d ON d.id = sp.department_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY u.full_name ASC`,
      params
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.markAttendance = async (req, res, next) => {
  try {
    const { subject_id, attendance_date, records } = req.body;
    const fpId = req.user.faculty_profile_id;

    if (req.user.role === 'faculty' && !(await ownsSubject(fpId, subject_id))) {
      return res.status(403).json({ message: 'Forbidden: You can only mark attendance for your assigned subjects.' });
    }

    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ message: 'Attendance records array is required.' });
    }

    await withTransaction(async (client) => {
      for (const rec of records) {
        const validStatus = ['present', 'absent', 'late', 'excused'].includes(rec.status) ? rec.status : 'present';
        await client.query(
          `INSERT INTO attendance (student_id, subject_id, faculty_id, attendance_date, status, remarks, marked_by)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (student_id, subject_id, attendance_date)
           DO UPDATE SET status = EXCLUDED.status, remarks = EXCLUDED.remarks, marked_by = EXCLUDED.marked_by`,
          [Number(rec.student_id), Number(subject_id), fpId || null, attendance_date, validStatus, rec.remarks || null, req.user.id]
        );
      }
    });

    await logActivity(req.user.id, 'ATTENDANCE_MARKED', 'attendance', Number(subject_id), `Marked attendance for ${records.length} students on ${attendance_date}.`);
    return res.status(201).json({ message: `Attendance saved for ${records.length} students.` });
  } catch (err) {
    return next(err);
  }
};

exports.getAttendanceBySubjectDate = async (req, res, next) => {
  try {
    const { subjectId, date } = req.query;
    if (!subjectId || !date) {
      return res.status(400).json({ message: 'subjectId and date are required.' });
    }
    if (req.user.role === 'faculty' && !(await ownsSubject(req.user.faculty_profile_id, subjectId))) {
      return res.status(403).json({ message: 'Forbidden: Not assigned to this subject.' });
    }

    const { rows } = await query(
      `SELECT sp.id AS student_id, u.full_name, sp.hall_ticket_no,
              COALESCE(a.status, 'present') AS status, COALESCE(a.remarks, '') AS remarks,
              (a.id IS NOT NULL) AS already_marked
       FROM enrollments e
       JOIN student_profiles sp ON sp.id = e.student_id
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN attendance a ON a.student_id = sp.id AND a.subject_id = $1 AND a.attendance_date = $2
       WHERE e.subject_id = $1 AND e.status = 'enrolled'
       ORDER BY u.full_name ASC`,
      [Number(subjectId), date]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getFacultyExams = async (req, res, next) => {
  try {
    const fpId = req.user.faculty_profile_id;
    const { rows } = await query(
      `SELECT e.*, s.code AS subject_code, s.name AS subject_name, c.name AS course_name
       FROM examinations e
       JOIN subjects s ON s.id = e.subject_id
       JOIN courses c ON c.id = e.course_id
       WHERE s.faculty_id = $1
       ORDER BY e.exam_date DESC`,
      [fpId]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getExamMarks = async (req, res, next) => {
  try {
    const examId = Number(req.params.examId);
    const examRes = await query(
      `SELECT e.*, s.faculty_id, s.code AS subject_code, s.name AS subject_name
       FROM examinations e JOIN subjects s ON s.id = e.subject_id
       WHERE e.id = $1`,
      [examId]
    );
    if (examRes.rows.length === 0) return res.status(404).json({ message: 'Examination not found.' });
    const exam = examRes.rows[0];

    if (req.user.role === 'faculty' && exam.faculty_id !== req.user.faculty_profile_id) {
      return res.status(403).json({ message: 'Forbidden: Not assigned to this examination subject.' });
    }

    const { rows } = await query(
      `SELECT sp.id AS student_id, u.full_name, sp.hall_ticket_no,
              r.id AS result_id, r.marks_obtained, r.grade, r.status, r.remarks
       FROM enrollments en
       JOIN student_profiles sp ON sp.id = en.student_id
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN results r ON r.examination_id = $1 AND r.student_id = sp.id AND r.subject_id = $2
       WHERE en.subject_id = $2 AND en.status = 'enrolled'
       ORDER BY u.full_name ASC`,
      [examId, exam.subject_id]
    );
    return res.json({ exam, students: rows });
  } catch (err) {
    return next(err);
  }
};

exports.enterResults = async (req, res, next) => {
  try {
    const { examination_id, subject_id, marks } = req.body;
    if (req.user.role === 'faculty' && !(await ownsSubject(req.user.faculty_profile_id, subject_id))) {
      return res.status(403).json({ message: 'Forbidden: You can only enter marks for your assigned subjects.' });
    }

    const examRes = await query('SELECT max_marks, is_published FROM examinations WHERE id = $1', [Number(examination_id)]);
    if (examRes.rows.length === 0) return res.status(404).json({ message: 'Examination not found.' });
    if (examRes.rows[0].is_published && req.user.role !== 'admin') {
      return res.status(400).json({ message: 'Results for this examination are already finalized and published.' });
    }

    const maxMarks = Number(examRes.rows[0].max_marks);
    if (!Array.isArray(marks) || marks.length === 0) {
      return res.status(400).json({ message: 'Marks list is required.' });
    }

    await withTransaction(async (client) => {
      for (const row of marks) {
        const score = Math.min(maxMarks, Math.max(0, Number(row.marks_obtained)));
        const grade = computeGrade(score, maxMarks);
        await client.query(
          `INSERT INTO results (examination_id, student_id, subject_id, marks_obtained, max_marks, grade, status, remarks, entered_by)
           VALUES ($1, $2, $3, $4, $5, $6, 'draft', $7, $8)
           ON CONFLICT (examination_id, student_id, subject_id)
           DO UPDATE SET marks_obtained = EXCLUDED.marks_obtained,
                         max_marks = EXCLUDED.max_marks,
                         grade = EXCLUDED.grade,
                         remarks = EXCLUDED.remarks,
                         entered_by = EXCLUDED.entered_by
           WHERE results.status <> 'published'`,
          [Number(examination_id), Number(row.student_id), Number(subject_id), score, maxMarks, grade, row.remarks || null, req.user.id]
        );
      }
    });

    await logActivity(req.user.id, 'MARKS_ENTERED', 'results', Number(examination_id), `Updated marks for ${marks.length} students.`);
    return res.status(201).json({ message: 'Examination marks saved successfully.' });
  } catch (err) {
    return next(err);
  }
};

exports.getAssignments = async (req, res, next) => {
  try {
    const fpId = req.user.faculty_profile_id;
    const { rows } = await query(
      `SELECT a.*, s.code AS subject_code, s.name AS subject_name,
              (SELECT COUNT(*)::int FROM assignment_submissions sub WHERE sub.assignment_id = a.id) AS submission_count,
              (SELECT COUNT(*)::int FROM enrollments e WHERE e.subject_id = a.subject_id AND e.status = 'enrolled') AS total_students
       FROM assignments a
       JOIN subjects s ON s.id = a.subject_id
       WHERE s.faculty_id = $1
       ORDER BY a.created_at DESC`,
      [fpId]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.createAssignment = async (req, res, next) => {
  try {
    const { subject_id, title, description, due_date, max_score, status } = req.body;
    const fpId = req.user.faculty_profile_id;
    if (req.user.role === 'faculty' && !(await ownsSubject(fpId, subject_id))) {
      return res.status(403).json({ message: 'Forbidden: You can only create assignments for your assigned subjects.' });
    }

    const { rows } = await query(
      `INSERT INTO assignments (subject_id, faculty_id, title, description, due_date, max_score, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [Number(subject_id), fpId || null, title.trim(), description.trim(), due_date, Number(max_score || 100), status || 'active']
    );
    await logActivity(req.user.id, 'ASSIGNMENT_CREATED', 'assignments', rows[0].id, `Created assignment: ${title}`);
    return res.status(201).json({ message: 'Assignment created successfully.', assignment: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.getSubmissions = async (req, res, next) => {
  try {
    const assignmentId = Number(req.params.assignmentId);
    const check = await query(
      `SELECT a.id, a.title, a.max_score, s.faculty_id
       FROM assignments a JOIN subjects s ON s.id = a.subject_id WHERE a.id = $1`,
      [assignmentId]
    );
    if (check.rows.length === 0) return res.status(404).json({ message: 'Assignment not found.' });
    if (req.user.role === 'faculty' && check.rows[0].faculty_id !== req.user.faculty_profile_id) {
      return res.status(403).json({ message: 'Forbidden.' });
    }

    const { rows } = await query(
      `SELECT sub.*, u.full_name, sp.hall_ticket_no
       FROM assignment_submissions sub
       JOIN student_profiles sp ON sp.id = sub.student_id
       JOIN users u ON u.id = sp.user_id
       WHERE sub.assignment_id = $1
       ORDER BY sub.submitted_at DESC`,
      [assignmentId]
    );
    return res.json({ assignment: check.rows[0], submissions: rows });
  } catch (err) {
    return next(err);
  }
};

exports.gradeSubmission = async (req, res, next) => {
  try {
    const submissionId = Number(req.params.submissionId);
    const { score, feedback } = req.body;
    const { rows } = await query(
      `SELECT sub.id, s.faculty_id FROM assignment_submissions sub
       JOIN assignments a ON a.id = sub.assignment_id
       JOIN subjects s ON s.id = a.subject_id
       WHERE sub.id = $1`,
      [submissionId]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Submission not found.' });
    if (req.user.role === 'faculty' && rows[0].faculty_id !== req.user.faculty_profile_id) {
      return res.status(403).json({ message: 'Forbidden.' });
    }

    const updated = await query(
      `UPDATE assignment_submissions
       SET score = $1, feedback = $2, status = 'graded', graded_by = $3, graded_at = NOW()
       WHERE id = $4 RETURNING *`,
      [Number(score), feedback || null, req.user.id, submissionId]
    );
    return res.json({ message: 'Submission graded.', submission: updated.rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.getFacultyTimetable = async (req, res, next) => {
  try {
    const fpId = req.user.faculty_profile_id;
    const { rows } = await query(
      `SELECT t.*, s.code AS subject_code, s.name AS subject_name, c.name AS course_name
       FROM timetable t
       JOIN subjects s ON s.id = t.subject_id
       JOIN courses c ON c.id = t.course_id
       WHERE t.faculty_id = $1
       ORDER BY
         CASE t.day_of_week
           WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3
           WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 ELSE 6
         END, t.start_time ASC`,
      [fpId]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getFacultyNotices = async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT n.*, u.full_name AS author_name
       FROM notices n LEFT JOIN users u ON u.id = n.author_id
       WHERE n.is_published = TRUE AND n.target_audience IN ('all', 'faculty')
       ORDER BY n.is_pinned DESC, n.created_at DESC`
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.postFacultyNotice = async (req, res, next) => {
  try {
    const { title, content, category, target_audience } = req.body;
    const audience = ['all', 'students'].includes(target_audience) ? target_audience : 'students';
    const { rows } = await query(
      `INSERT INTO notices (title, content, category, target_audience, is_published, author_id)
       VALUES ($1, $2, $3, $4, TRUE, $5) RETURNING *`,
      [title.trim(), content.trim(), category || 'Academic', audience, req.user.id]
    );
    await logActivity(req.user.id, 'NOTICE_CREATED', 'notices', rows[0].id, `Faculty posted notice: ${title}`);
    return res.status(201).json({ message: 'Academic notice posted.', notice: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.getClassReports = async (req, res, next) => {
  try {
    const fpId = req.user.faculty_profile_id;
    const { rows } = await query(
      `SELECT s.id, s.code, s.name, c.name AS course_name,
              (SELECT COUNT(*)::int FROM enrollments e WHERE e.subject_id = s.id AND e.status = 'enrolled') AS student_count,
              COALESCE((SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE a.status IN ('present','late','excused')) / NULLIF(COUNT(*), 0), 1)
                        FROM attendance a WHERE a.subject_id = s.id), 0) AS attendance_pct,
              COALESCE((SELECT ROUND(AVG((r.marks_obtained / NULLIF(r.max_marks, 0)) * 100), 1)
                        FROM results r WHERE r.subject_id = s.id), 0) AS avg_score_pct,
              (SELECT COUNT(*)::int FROM assignments asg WHERE asg.subject_id = s.id) AS assignments_count
       FROM subjects s
       JOIN courses c ON c.id = s.course_id
       WHERE s.faculty_id = $1
       ORDER BY s.code ASC`,
      [fpId]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};
