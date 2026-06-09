const express = require('express');
const { body } = require('express-validator');
const { getUsers, createUser, updateUser, deleteUser } = require('../controllers/userController');
const { isAuthenticated } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.use(isAuthenticated);

router.get('/', getUsers);

router.post(
  '/',
  [
    body('username').trim().notEmpty().withMessage('Username is required.'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
    body('fullname').trim().notEmpty().withMessage('Full name is required.'),
    body('role').isIn(['admin', 'staff']).withMessage('Role must be admin or staff.'),
  ],
  validate,
  createUser
);

router.put(
  '/:id',
  [
    body('username').trim().notEmpty().withMessage('Username is required.'),
    body('fullname').trim().notEmpty().withMessage('Full name is required.'),
    body('role').isIn(['admin', 'staff']).withMessage('Role must be admin or staff.'),
  ],
  validate,
  updateUser
);

router.delete('/:id', deleteUser);

module.exports = router;
