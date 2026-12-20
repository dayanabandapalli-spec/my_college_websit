const express = require('express');
const { body } = require('express-validator');
const authenticateToken = require('../middleware/authenticateToken');
const authorizeRole = require('../middleware/authorizeRole');
const handleValidation = require('../middleware/validate');
const ctrl = require('../controllers/adminController');

const router = express.Router();
router.use(authenticateToken, authorizeRole('admin'));

// Dashboard
router.get('/dashboard', ctrl.getDashboard);

// Students
router.get('/students', ctrl.listStudents);
router.post('/students', [
  body('full_name').trim().notEmpty(),
  body('email').isEmail(),
  handleValidation,
], ctrl.createStudent);
router.put('/students/:id', ctrl.updateStudent);
router.delete('/students/:id', ctrl.deleteStudent);

// Faculty
router.get('/faculty', ctrl.listFaculty);
router.post('/faculty', [
  body('full_name').trim().notEmpty(),
  body('email').isEmail(),
  handleValidation,
], ctrl.createFaculty);
router.put('/faculty/:id', ctrl.updateFaculty);
router.delete('/faculty/:id', ctrl.deleteFaculty);

// Departments
router.get('/departments', ctrl.listDepartments);
router.post('/departments', [
  body('code').trim().notEmpty(),
  body('name').trim().notEmpty(),
  handleValidation,
], ctrl.createDepartment);
router.put('/departments/:id', ctrl.updateDepartment);
router.delete('/departments/:id', ctrl.deleteDepartment);

// Courses
router.get('/courses', ctrl.listCourses);
router.post('/courses', [
  body('department_id').isInt(),
  body('code').trim().notEmpty(),
  body('name').trim().notEmpty(),
  body('duration_years').isInt({ min: 1, max: 8 }),
  handleValidation,
], ctrl.createCourse);
router.put('/courses/:id', ctrl.updateCourse);
router.delete('/courses/:id', ctrl.deleteCourse);

// Subjects
router.get('/subjects', ctrl.listSubjects);
router.post('/subjects', [
  body('course_id').isInt(),
  body('code').trim().notEmpty(),
  body('name').trim().notEmpty(),
  handleValidation,
], ctrl.createSubject);
router.put('/subjects/:id', ctrl.updateSubject);
router.delete('/subjects/:id', ctrl.deleteSubject);

// Attendance
router.get('/attendance', ctrl.listAttendance);

// Examinations & Results
router.get('/examinations', ctrl.listExaminations);
router.post('/examinations', [
  body('name').trim().notEmpty(),
  body('course_id').isInt(),
  body('exam_date').notEmpty(),
  handleValidation,
], ctrl.createExamination);
router.delete('/examinations/:id', ctrl.deleteExamination);
router.put('/examinations/:id/publish', ctrl.publishExaminationResults);
router.get('/results', ctrl.listAllResults);

// Timetable
router.get('/timetable', ctrl.listTimetable);
router.post('/timetable', ctrl.createTimetableSlot);
router.delete('/timetable/:id', ctrl.deleteTimetableSlot);

// Assignments
router.get('/assignments', ctrl.listAllAssignments);
router.delete('/assignments/:id', ctrl.deleteAssignment);

// Fees
router.get('/fees', ctrl.listFees);
router.post('/fees', [
  body('student_id').isInt(),
  body('title').trim().notEmpty(),
  body('total_amount').isFloat({ min: 0 }),
  body('due_date').notEmpty(),
  handleValidation,
], ctrl.createFee);
router.post('/fees/:id/pay', ctrl.recordFeePayment);
router.delete('/fees/:id', ctrl.deleteFee);

// Notices
router.get('/notices', ctrl.listNotices);
router.post('/notices', [
  body('title').trim().notEmpty(),
  body('content').trim().notEmpty(),
  handleValidation,
], ctrl.createNotice);
router.put('/notices/:id', ctrl.updateNotice);
router.delete('/notices/:id', ctrl.deleteNotice);

// Reports & Admissions
router.get('/reports', ctrl.getReports);
router.put('/applications/:id/status', ctrl.updateApplicationStatus);

module.exports = router;
