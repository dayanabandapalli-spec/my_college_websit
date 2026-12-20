const express = require('express');
const authenticateToken = require('../middleware/authenticateToken');
const authorizeRole = require('../middleware/authorizeRole');
const { documentUpload } = require('../middleware/upload');
const ctrl = require('../controllers/studentController');

const router = express.Router();
router.use(authenticateToken);

// Self-service student portal routes (placed before /:id)
router.get('/me/dashboard', authorizeRole('student'), ctrl.getStudentDashboard);
router.get('/me/assignments', authorizeRole('student'), ctrl.getStudentAssignments);
router.post('/me/assignments/:assignmentId/submit', authorizeRole('student'), documentUpload.single('file'), ctrl.submitAssignment);
router.get('/me/fees', authorizeRole('student'), ctrl.getStudentFees);
router.get('/me/notices', authorizeRole('student'), ctrl.getStudentNotices);

// REST endpoints per specification
router.get('/', authorizeRole('faculty', 'admin'), ctrl.getStudents);
router.get('/:id', authorizeRole('student', 'faculty', 'admin'), ctrl.getStudentById);
router.put('/:id', authorizeRole('student', 'admin'), ctrl.updateStudent);
router.get('/:id/attendance', authorizeRole('student', 'faculty', 'admin'), ctrl.getStudentAttendance);
router.get('/:id/results', authorizeRole('student', 'faculty', 'admin'), ctrl.getStudentResults);
router.get('/:id/courses', authorizeRole('student', 'faculty', 'admin'), ctrl.getStudentCourses);
router.get('/:id/timetable', authorizeRole('student', 'faculty', 'admin'), ctrl.getStudentTimetable);

module.exports = router;
