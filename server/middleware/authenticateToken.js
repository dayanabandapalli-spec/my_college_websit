const jwt = require('jsonwebtoken');
const { query } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_only_change_me_my_college_secret';

async function authenticateToken(req, res, next) {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.cookies && req.cookies.mc_token) {
      token = req.cookies.mc_token;
    }

    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const { rows } = await query(
      `SELECT u.id, u.full_name, u.email, u.role, u.phone, u.avatar_url, u.is_active,
              sp.id AS student_profile_id, sp.hall_ticket_no, sp.student_code,
              fp.id AS faculty_profile_id, fp.employee_code
       FROM users u
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       LEFT JOIN faculty_profiles fp ON fp.user_id = u.id
       WHERE u.id = $1`,
      [decoded.id]
    );

    if (rows.length === 0 || !rows[0].is_active) {
      return res.status(401).json({ message: 'Account not found or deactivated.' });
    }

    req.user = rows[0];
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ message: 'Invalid authentication token.' });
  }
}

module.exports = authenticateToken;
