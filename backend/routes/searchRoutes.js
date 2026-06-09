const express = require('express');
const { globalSearch } = require('../controllers/searchController');
const { isAuthenticated } = require('../middleware/auth');

const router = express.Router();

router.use(isAuthenticated);
router.get('/', globalSearch);

module.exports = router;
