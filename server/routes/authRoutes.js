const express = require('express');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const authenticateToken = require('../middleware/authenticateToken');
const handleValidation = require('../middleware/validate');
const { avatarUpload } = require('../middleware/upload');
const ctrl = require('../controllers/authController');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again in 15 minutes.' },
});

router.post(
  '/register',
  authLimiter,
  [
    body('full_name').trim().isLength({ min: 2, max: 150 }).withMessage('Full name is required'),
    body('email').isEmail().withMessage('Valid email address is required'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long'),
    body('department_id').optional({ nullable: true, checkFalsy: true }).isInt(),
    body('course_id').optional({ nullable: true, checkFalsy: true }).isInt(),
    handleValidation,
  ],
  ctrl.registerStudent
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
    handleValidation,
  ],
  ctrl.login
);

router.post('/logout', ctrl.logout);
router.get('/me', authenticateToken, ctrl.me);

router.put(
  '/change-password',
  authenticateToken,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters long'),
    handleValidation,
  ],
  ctrl.changePassword
);

router.put('/profile', authenticateToken, ctrl.updateProfile);
router.post('/avatar', authenticateToken, avatarUpload.single('avatar'), ctrl.uploadAvatar);

module.exports = router;
