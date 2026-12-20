const express = require('express');
const { body } = require('express-validator');
const handleValidation = require('../middleware/validate');
const ctrl = require('../controllers/publicController');

const router = express.Router();

router.get('/home', ctrl.getHomeSummary);
router.get('/departments', ctrl.getDepartments);
router.get('/courses', ctrl.getCourses);
router.get('/faculty', ctrl.getFaculty);
router.get('/notices', ctrl.getPublicNotices);
router.get('/events', ctrl.getEvents);
router.get('/gallery', ctrl.getGallery);
router.get('/testimonials', ctrl.getTestimonials);

router.post(
  '/contact',
  [
    body('full_name').trim().notEmpty().withMessage('Full name is required').isLength({ max: 150 }),
    body('email').isEmail().withMessage('Valid email is required'),
    body('subject').trim().notEmpty().withMessage('Subject is required').isLength({ max: 200 }),
    body('message').trim().isLength({ min: 10, max: 3000 }).withMessage('Message must be at least 10 characters'),
    handleValidation,
  ],
  ctrl.submitContactInquiry
);

router.post(
  '/admissions',
  [
    body('full_name').trim().notEmpty().withMessage('Full name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('phone').trim().notEmpty().withMessage('Phone number is required'),
    body('course_id').optional({ nullable: true, checkFalsy: true }).isInt().withMessage('Invalid course selected'),
    body('percentage').optional({ nullable: true, checkFalsy: true }).isFloat({ min: 0, max: 100 }).withMessage('Percentage must be between 0 and 100'),
    handleValidation,
  ],
  ctrl.submitAdmissionApplication
);

module.exports = router;
