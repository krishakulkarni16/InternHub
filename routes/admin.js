const express = require('express');
const router = express.Router();
const { getDashboardStats, getAllStudents, getAllFaculty, addFaculty, deleteUser, generateReport, getAllInternshipsAdmin } = require('../controllers/adminController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/dashboard', authenticateToken, requireRole('admin', 'faculty'), getDashboardStats);
router.get('/students', authenticateToken, requireRole('admin', 'faculty'), getAllStudents);
router.get('/faculty', authenticateToken, requireRole('admin'), getAllFaculty);
router.post('/faculty', authenticateToken, requireRole('admin'), addFaculty);
router.delete('/users/:id', authenticateToken, requireRole('admin'), deleteUser);
router.get('/reports', authenticateToken, requireRole('admin', 'faculty'), generateReport);
router.get('/internships', authenticateToken, requireRole('admin'), getAllInternshipsAdmin);

module.exports = router;