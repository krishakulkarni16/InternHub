const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { applyForInternship, getStudentApplications, getAllApplications, updateApplicationStatus, uploadOfferLetter } = require('../controllers/applicationController');
const { authenticateToken, requireRole } = require('../middleware/auth');

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/\s/g, '_'))
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.pdf', '.jpg', '.jpeg', '.png'].includes(ext)) cb(null, true);
    else cb(new Error('Only PDF, JPG, PNG allowed'));
}});

router.post('/', authenticateToken, requireRole('student'), upload.single('offer_letter'), applyForInternship);
router.get('/my', authenticateToken, requireRole('student'), getStudentApplications);
router.get('/', authenticateToken, requireRole('faculty', 'admin'), getAllApplications);
router.put('/:id/status', authenticateToken, requireRole('faculty', 'admin'), updateApplicationStatus);
router.post('/upload-offer', authenticateToken, requireRole('student'), upload.single('offer_letter'), uploadOfferLetter);

module.exports = router;
