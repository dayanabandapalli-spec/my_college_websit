const { query } = require('../config/db');

function computeGrade(marks, maxMarks = 100) {
  const pct = maxMarks > 0 ? (Number(marks) / Number(maxMarks)) * 100 : 0;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 40) return 'D';
  return 'F';
}

function generateStudentCode() {
  const yr = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `STU-${yr}-${rand}`;
}

function generateHallTicket(deptCode = 'GEN') {
  const yr = String(new Date().getFullYear()).slice(-2);
  const rand = Math.floor(100 + Math.random() * 900);
  const alpha = Math.random().toString(36).slice(2, 4).toUpperCase();
  return `MC${yr}${deptCode.toUpperCase().slice(0, 4)}${rand}${alpha}`;
}

function generateEmployeeCode() {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `FAC-${rand}`;
}

async function logActivity(userId, action, entityType, entityId, details) {
  try {
    await query(
      `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId || null, action, entityType || null, entityId || null, details || null]
    );
  } catch (err) {
    console.warn('Activity log write skipped:', err.message);
  }
}

function getPagination(queryParams, defaultLimit = 20) {
  const page = Math.max(1, parseInt(queryParams.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(queryParams.limit, 10) || defaultLimit));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function safeFeeStatus(total, paid, dueDate) {
  const t = Number(total);
  const p = Number(paid);
  if (p >= t && t > 0) return 'paid';
  if (p > 0) return 'partial';
  if (dueDate && new Date(dueDate) < new Date()) return 'overdue';
  return 'pending';
}

module.exports = {
  computeGrade,
  generateStudentCode,
  generateHallTicket,
  generateEmployeeCode,
  logActivity,
  getPagination,
  safeFeeStatus,
};
