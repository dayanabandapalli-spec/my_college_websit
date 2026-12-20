const { query } = require('../config/db');

exports.getHomeSummary = async (_req, res, next) => {
  try {
    const [statsRes, deptsRes, facultyRes, noticesRes, eventsRes, galleryRes, testimonialsRes] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM student_profiles) AS students,
          (SELECT COUNT(*)::int FROM faculty_profiles) AS faculty,
          (SELECT COUNT(*)::int FROM departments) AS departments,
          (SELECT COUNT(*)::int FROM courses WHERE is_active = TRUE) AS courses
      `),
      query(`
        SELECT d.*,
          (SELECT COUNT(*)::int FROM courses c WHERE c.department_id = d.id) AS course_count,
          (SELECT COUNT(*)::int FROM faculty_profiles fp WHERE fp.department_id = d.id) AS faculty_count
        FROM departments d ORDER BY d.name ASC LIMIT 6
      `),
      query(`
        SELECT fp.id, u.full_name, u.avatar_url, fp.designation, fp.qualification, fp.specialization,
               fp.experience_years, d.name AS department_name
        FROM faculty_profiles fp
        JOIN users u ON u.id = fp.user_id
        LEFT JOIN departments d ON d.id = fp.department_id
        WHERE fp.show_on_website = TRUE AND u.is_active = TRUE
        ORDER BY fp.experience_years DESC LIMIT 6
      `),
      query(`
        SELECT id, title, content, category, is_pinned, created_at
        FROM notices
        WHERE is_published = TRUE AND target_audience = 'all'
        ORDER BY is_pinned DESC, created_at DESC LIMIT 5
      `),
      query(`SELECT * FROM events ORDER BY is_featured DESC, event_date ASC LIMIT 4`),
      query(`SELECT * FROM gallery_items ORDER BY id ASC LIMIT 6`),
      query(`SELECT * FROM testimonials WHERE is_featured = TRUE ORDER BY id ASC LIMIT 6`),
    ]);

    return res.json({
      stats: statsRes.rows[0],
      departments: deptsRes.rows,
      faculty: facultyRes.rows,
      notices: noticesRes.rows,
      events: eventsRes.rows,
      gallery: galleryRes.rows,
      testimonials: testimonialsRes.rows,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getDepartments = async (_req, res, next) => {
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

exports.getCourses = async (req, res, next) => {
  try {
    const { departmentId, level, search } = req.query;
    const conditions = ['c.is_active = TRUE'];
    const params = [];

    if (departmentId) {
      params.push(departmentId);
      conditions.push(`c.department_id = $${params.length}`);
    }
    if (level) {
      params.push(level);
      conditions.push(`LOWER(c.degree_level) = LOWER($${params.length})`);
    }
    if (search) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(c.name ILIKE $${params.length} OR c.code ILIKE $${params.length} OR d.name ILIKE $${params.length})`);
    }

    const { rows } = await query(
      `SELECT c.*, d.name AS department_name, d.code AS department_code,
              (SELECT COUNT(*)::int FROM subjects s WHERE s.course_id = c.id) AS subject_count
       FROM courses c
       JOIN departments d ON d.id = c.department_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY d.name ASC, c.name ASC`,
      params
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getFaculty = async (req, res, next) => {
  try {
    const { departmentId, search } = req.query;
    const conditions = ['fp.show_on_website = TRUE', 'u.is_active = TRUE'];
    const params = [];

    if (departmentId) {
      params.push(departmentId);
      conditions.push(`fp.department_id = $${params.length}`);
    }
    if (search) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(u.full_name ILIKE $${params.length} OR fp.specialization ILIKE $${params.length} OR fp.designation ILIKE $${params.length})`);
    }

    const { rows } = await query(
      `SELECT fp.id, u.full_name, u.email, u.avatar_url, fp.employee_code, fp.designation,
              fp.qualification, fp.specialization, fp.experience_years, fp.office_room,
              fp.office_hours, fp.bio, d.name AS department_name, d.id AS department_id
       FROM faculty_profiles fp
       JOIN users u ON u.id = fp.user_id
       LEFT JOIN departments d ON d.id = fp.department_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY fp.experience_years DESC, u.full_name ASC`,
      params
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getPublicNotices = async (req, res, next) => {
  try {
    const { category } = req.query;
    const params = [];
    let where = `WHERE n.is_published = TRUE AND n.target_audience = 'all'`;
    if (category && category !== 'All') {
      params.push(category);
      where += ` AND n.category = $${params.length}`;
    }
    const { rows } = await query(
      `SELECT n.id, n.title, n.content, n.category, n.is_pinned, n.created_at, u.full_name AS author_name
       FROM notices n
       LEFT JOIN users u ON u.id = n.author_id
       ${where}
       ORDER BY n.is_pinned DESC, n.created_at DESC`,
      params
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getEvents = async (_req, res, next) => {
  try {
    const { rows } = await query(`SELECT * FROM events ORDER BY event_date ASC`);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getGallery = async (_req, res, next) => {
  try {
    const { rows } = await query(`SELECT * FROM gallery_items ORDER BY id ASC`);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getTestimonials = async (_req, res, next) => {
  try {
    const { rows } = await query(`SELECT * FROM testimonials WHERE is_featured = TRUE ORDER BY id ASC`);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.submitContactInquiry = async (req, res, next) => {
  try {
    const { full_name, email, phone, subject, message } = req.body;
    const { rows } = await query(
      `INSERT INTO contact_inquiries (full_name, email, phone, subject, message)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, created_at`,
      [full_name.trim(), email.trim().toLowerCase(), phone || null, subject.trim(), message.trim()]
    );
    return res.status(201).json({
      message: 'Thank you for contacting My College. Our admissions desk will respond shortly.',
      inquiry: rows[0],
    });
  } catch (err) {
    return next(err);
  }
};

exports.submitAdmissionApplication = async (req, res, next) => {
  try {
    const { full_name, email, phone, course_id, previous_school, percentage, statement } = req.body;
    const { rows } = await query(
      `INSERT INTO admission_applications (full_name, email, phone, course_id, previous_school, percentage, statement)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, status, created_at`,
      [
        full_name.trim(),
        email.trim().toLowerCase(),
        phone.trim(),
        course_id || null,
        previous_school || null,
        percentage !== '' && percentage !== undefined ? Number(percentage) : null,
        statement || null,
      ]
    );
    return res.status(201).json({
      message: 'Your admission application has been submitted successfully!',
      application: rows[0],
    });
  } catch (err) {
    return next(err);
  }
};
