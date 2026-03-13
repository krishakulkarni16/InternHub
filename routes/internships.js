const express = require('express');
const router = express.Router();
const { getAllInternships, getInternshipById, createInternship, updateInternship, deleteInternship, getFacultyInternships } = require('../controllers/internshipController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/', authenticateToken, getAllInternships);
router.get('/my', authenticateToken, requireRole('faculty'), getFacultyInternships);
router.get('/:id', authenticateToken, getInternshipById);
router.post('/', authenticateToken, requireRole('faculty', 'admin'), createInternship);
router.put('/:id', authenticateToken, requireRole('faculty', 'admin'), updateInternship);
router.delete('/:id', authenticateToken, requireRole('faculty', 'admin'), deleteInternship);

module.exports = router;
