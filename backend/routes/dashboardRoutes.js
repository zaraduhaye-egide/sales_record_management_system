const express = require('express');
const { getDashboardStats } = require('../controllers/dashboardController');
const { isAuthenticated } = require('../middleware/auth');

const router = express.Router();

router.use(isAuthenticated);
router.get('/', getDashboardStats);

module.exports = router;
