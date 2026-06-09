const express = require('express');
const { body } = require('express-validator');
const { getItems, getAllItems, createItem, updateItem, deleteItem } = require('../controllers/itemController');
const { isAuthenticated } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.use(isAuthenticated);

router.get('/', getItems);
router.get('/all', getAllItems);

router.post(
  '/',
  [
    body('item_name').trim().notEmpty().withMessage('Item name is required.'),
    body('unit_measure').trim().notEmpty().withMessage('Unit measure is required.'),
    body('quantity').isInt({ min: 0 }).withMessage('Quantity cannot be negative.'),
    body('unit_price').isFloat({ min: 0 }).withMessage('Unit price cannot be negative.'),
  ],
  validate,
  createItem
);

router.put(
  '/:id',
  [
    body('item_name').trim().notEmpty().withMessage('Item name is required.'),
    body('unit_measure').trim().notEmpty().withMessage('Unit measure is required.'),
    body('quantity').isInt({ min: 0 }).withMessage('Quantity cannot be negative.'),
    body('unit_price').isFloat({ min: 0 }).withMessage('Unit price cannot be negative.'),
  ],
  validate,
  updateItem
);

router.delete('/:id', deleteItem);

module.exports = router;
