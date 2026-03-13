const express = require('express');
const router = express.Router();
const { getReportData, getFilterOptions } = require('../controllers/reportController');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Both faculty and admin can access reports
router.get('/internships', authenticateToken, requireRole('faculty', 'admin'), getReportData);
router.get('/filter-options', authenticateToken, requireRole('faculty', 'admin'), getFilterOptions);

module.exports = router;
