const express = require('express');
const { body } = require('express-validator');
const { login, logout, getMe, changePassword, updateProfile } = require('../controllers/authController');
const { isAuthenticated } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.post(
  '/login',
  [
    body('username').trim().notEmpty().withMessage('Username is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validate,
  login
);

router.post('/logout', logout);
router.get('/me', getMe);

router.put(
  '/change-password',
  isAuthenticated,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters.'),
  ],
  validate,
  changePassword
);

router.put(
  '/profile',
  isAuthenticated,
  [body('fullname').trim().notEmpty().withMessage('Full name is required.')],
  validate,
  updateProfile
);

module.exports = router;
