const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { query, withTransaction } = require('../config/db');
const { generateStudentCode, generateHallTicket, logActivity } = require('../utils/helpers');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_only_change_me_my_college_secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';
const SALT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

function setAuthCookie(res, token) {
  res.cookie('mc_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000,
  });
}

async function fetchFullUser(userId) {
  const { rows } = await query(
    `SELECT u.id, u.full_name, u.email, u.role, u.phone, u.avatar_url, u.is_active, u.last_login_at, u.created_at,
            sp.id AS student_profile_id, sp.student_code, sp.hall_ticket_no, sp.department_id AS student_department_id,
            sp.course_id, sp.branch, sp.academic_year, sp.current_year, sp.current_semester, sp.section,
            sp.address, sp.guardian_name, sp.guardian_phone, sp.bio AS student_bio, sp.date_of_birth, sp.gender, sp.blood_group,
            sd.name AS student_department_name, sc.name AS course_name,
            fp.id AS faculty_profile_id, fp.employee_code, fp.department_id AS faculty_department_id,
            fp.designation, fp.qualification, fp.specialization, fp.experience_years, fp.office_room,
            fp.office_hours, fp.bio AS faculty_bio, fd.name AS faculty_department_name
     FROM users u
     LEFT JOIN student_profiles sp ON sp.user_id = u.id
     LEFT JOIN departments sd ON sd.id = sp.department_id
     LEFT JOIN courses sc ON sc.id = sp.course_id
     LEFT JOIN faculty_profiles fp ON fp.user_id = u.id
     LEFT JOIN departments fd ON fd.id = fp.department_id
     WHERE u.id = $1`,
    [userId]
  );
  return rows[0] || null;
}

exports.registerStudent = async (req, res, next) => {
  try {
    const { full_name, email, password, phone, department_id, course_id, branch, guardian_name, guardian_phone } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [normalizedEmail]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const newUserId = await withTransaction(async (client) => {
      const userRes = await client.query(
        `INSERT INTO users (full_name, email, password_hash, role, phone)
         VALUES ($1, $2, $3, 'student', $4) RETURNING id`,
        [full_name.trim(), normalizedEmail, passwordHash, phone || null]
      );
      const userId = userRes.rows[0].id;

      let deptCode = 'GEN';
      let validDeptId = department_id ? Number(department_id) : null;
      if (validDeptId) {
        const dRes = await client.query('SELECT code FROM departments WHERE id = $1', [validDeptId]);
        if (dRes.rows.length > 0) deptCode = dRes.rows[0].code;
        else validDeptId = null;
      }

      const validCourseId = course_id ? Number(course_id) : null;
      const profileRes = await client.query(
        `INSERT INTO student_profiles (user_id, student_code, hall_ticket_no, department_id, course_id, branch, academic_year, current_year, current_semester, section, guardian_name, guardian_phone)
         VALUES ($1, $2, $3, $4, $5, $6, '2026-2027', 1, 1, 'A', $7, $8)
         RETURNING id`,
        [
          userId,
          generateStudentCode(),
          generateHallTicket(deptCode),
          validDeptId,
          validCourseId,
          branch || null,
          guardian_name || null,
          guardian_phone || null,
        ]
      );

      // Auto-enroll in semester 1 subjects for the selected course if any exist
      if (validCourseId) {
        await client.query(
          `INSERT INTO enrollments (student_id, subject_id, academic_year, status)
           SELECT $1, id, '2026-2027', 'enrolled' FROM subjects WHERE course_id = $2
           ON CONFLICT DO NOTHING`,
          [profileRes.rows[0].id, validCourseId]
        );
      }

      return userId;
    });

    await logActivity(newUserId, 'STUDENT_REGISTERED', 'users', newUserId, `${full_name} registered as a student.`);
    const user = await fetchFullUser(newUserId);
    const token = signToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      message: 'Registration successful! Welcome to My College.',
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const { rows } = await query(
      'SELECT id, email, password_hash, role, is_active FROM users WHERE LOWER(email) = LOWER($1)',
      [normalizedEmail]
    );
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const account = rows[0];
    if (!account.is_active) {
      return res.status(403).json({ message: 'Your account has been deactivated. Contact the administrator.' });
    }

    const valid = await bcrypt.compare(password, account.password_hash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [account.id]);
    const user = await fetchFullUser(account.id);
    const token = signToken(user);
    setAuthCookie(res, token);

    return res.json({ message: 'Login successful.', token, user });
  } catch (err) {
    return next(err);
  }
};

exports.logout = async (_req, res) => {
  res.clearCookie('mc_token', { httpOnly: true, sameSite: 'lax' });
  return res.json({ message: 'Logged out successfully.' });
};

exports.me = async (req, res, next) => {
  try {
    const user = await fetchFullUser(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'User not found.' });

    const match = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!match) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, req.user.id]);
    await logActivity(req.user.id, 'PASSWORD_CHANGED', 'users', req.user.id, 'User updated account password.');
    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { full_name, phone, address, guardian_name, guardian_phone, bio, office_hours, office_room } = req.body;

    await withTransaction(async (client) => {
      if (full_name || phone !== undefined) {
        await client.query(
          `UPDATE users SET full_name = COALESCE($1, full_name), phone = COALESCE($2, phone) WHERE id = $3`,
          [full_name ? full_name.trim() : null, phone !== undefined ? phone : null, req.user.id]
        );
      }

      if (req.user.role === 'student') {
        await client.query(
          `UPDATE student_profiles
           SET address = COALESCE($1, address),
               guardian_name = COALESCE($2, guardian_name),
               guardian_phone = COALESCE($3, guardian_phone),
               bio = COALESCE($4, bio)
           WHERE user_id = $5`,
          [address ?? null, guardian_name ?? null, guardian_phone ?? null, bio ?? null, req.user.id]
        );
      } else if (req.user.role === 'faculty') {
        await client.query(
          `UPDATE faculty_profiles
           SET office_hours = COALESCE($1, office_hours),
               office_room = COALESCE($2, office_room),
               bio = COALESCE($3, bio)
           WHERE user_id = $4`,
          [office_hours ?? null, office_room ?? null, bio ?? null, req.user.id]
        );
      }
    });

    const user = await fetchFullUser(req.user.id);
    return res.json({ message: 'Profile updated successfully.', user });
  } catch (err) {
    return next(err);
  }
};

exports.uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please select an image file to upload.' });
    }
    const avatarUrl = `/uploads/${req.file.filename}`;
    await query('UPDATE users SET avatar_url = $1 WHERE id = $2', [avatarUrl, req.user.id]);
    const user = await fetchFullUser(req.user.id);
    return res.json({ message: 'Profile picture updated.', avatar_url: avatarUrl, user });
  } catch (err) {
    return next(err);
  }
};
