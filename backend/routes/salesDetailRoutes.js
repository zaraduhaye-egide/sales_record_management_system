const express = require('express');
const { getSalesDetails, getSalesDetailById } = require('../controllers/salesDetailController');
const { isAuthenticated } = require('../middleware/auth');

const router = express.Router();

router.use(isAuthenticated);

router.get('/', getSalesDetails);
router.get('/:id', getSalesDetailById);

module.exports = router;
