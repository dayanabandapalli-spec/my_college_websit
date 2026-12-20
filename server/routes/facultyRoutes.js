const express = require('express');
const { body } = require('express-validator');
const authenticateToken = require('../middleware/authenticateToken');
const authorizeRole = require('../middleware/authorizeRole');
const handleValidation = require('../middleware/validate');
const ctrl = require('../controllers/facultyController');

const router = express.Router();
router.use(authenticateToken);

// Self-service faculty dashboard routes
router.get('/me/dashboard', authorizeRole('faculty'), ctrl.getFacultyDashboard);
router.get('/me/students', authorizeRole('faculty'), ctrl.getAssignedStudents);
router.get('/me/attendance', authorizeRole('faculty', 'admin'), ctrl.getAttendanceBySubjectDate);
router.get('/me/exams', authorizeRole('faculty'), ctrl.getFacultyExams);
router.get('/me/exams/:examId/marks', authorizeRole('faculty', 'admin'), ctrl.getExamMarks);
router.get('/me/assignments', authorizeRole('faculty'), ctrl.getAssignments);
router.get('/me/assignments/:assignmentId/submissions', authorizeRole('faculty', 'admin'), ctrl.getSubmissions);
router.put('/me/submissions/:submissionId/grade', authorizeRole('faculty', 'admin'), ctrl.gradeSubmission);
router.get('/me/timetable', authorizeRole('faculty'), ctrl.getFacultyTimetable);
router.get('/me/notices', authorizeRole('faculty'), ctrl.getFacultyNotices);
router.post('/me/notices', authorizeRole('faculty'), [
  body('title').trim().notEmpty(),
  body('content').trim().notEmpty(),
  handleValidation,
], ctrl.postFacultyNotice);
router.get('/me/reports', authorizeRole('faculty'), ctrl.getClassReports);

// Spec endpoints
router.post('/attendance', authorizeRole('faculty', 'admin'), ctrl.markAttendance);
router.post('/results', authorizeRole('faculty', 'admin'), ctrl.enterResults);
router.post('/assignments', authorizeRole('faculty', 'admin'), [
  body('subject_id').isInt(),
  body('title').trim().notEmpty(),
  body('description').trim().notEmpty(),
  body('due_date').notEmpty(),
  handleValidation,
], ctrl.createAssignment);

router.get('/', authorizeRole('student', 'faculty', 'admin'), ctrl.getFacultyList);
router.get('/:id', authorizeRole('student', 'faculty', 'admin'), ctrl.getFacultyById);
router.get('/:id/classes', authorizeRole('faculty', 'admin'), ctrl.getFacultyClasses);

module.exports = router;
