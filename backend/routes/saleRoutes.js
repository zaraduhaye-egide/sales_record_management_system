const express = require('express');
const { body } = require('express-validator');
const { getSales, createSale, updateSale, deleteSale, getSaleById } = require('../controllers/saleController');
const { isAuthenticated } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.use(isAuthenticated);

router.get('/', getSales);
router.get('/:id', getSaleById);

router.post(
  '/',
  [
    body('customer_name').trim().notEmpty().withMessage('Customer name is required.'),
    body('sale_date').notEmpty().withMessage('Sale date is required.'),
    body('items').isArray({ min: 1 }).withMessage('At least one item is required.'),
    body('items.*.item_id').isInt().withMessage('Valid item ID is required.'),
    body('items.*.quantity_sold').isInt({ min: 1 }).withMessage('Quantity sold must be at least 1.'),
  ],
  validate,
  createSale
);

router.put(
  '/:id',
  [
    body('customer_name').trim().notEmpty().withMessage('Customer name is required.'),
    body('sale_date').notEmpty().withMessage('Sale date is required.'),
    body('items').isArray({ min: 1 }).withMessage('At least one item is required.'),
    body('items.*.item_id').isInt().withMessage('Valid item ID is required.'),
    body('items.*.quantity_sold').isInt({ min: 1 }).withMessage('Quantity sold must be at least 1.'),
  ],
  validate,
  updateSale
);

router.delete('/:id', deleteSale);

module.exports = router;
