const db = require('../config/db');
const path = require('path');

const applyForInternship = async (req, res) => {
    const { internship_id } = req.body;
    try {
        const [student] = await db.query('SELECT student_id FROM students WHERE user_id = ?', [req.user.user_id]);
        if (student.length === 0) return res.status(404).json({ success: false, message: 'Student profile not found.' });
        const student_id = student[0].student_id;
        const [existing] = await db.query('SELECT * FROM applications WHERE student_id = ? AND internship_id = ?', [student_id, internship_id]);
        if (existing.length > 0) return res.status(409).json({ success: false, message: 'Already applied.' });
        const offer_letter = req.file ? req.file.filename : null;
        await db.query('INSERT INTO applications (student_id, internship_id, offer_letter, status) VALUES (?, ?, ?, "applied")', [student_id, internship_id, offer_letter]);
        res.status(201).json({ success: true, message: 'Application submitted.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const getStudentApplications = async (req, res) => {
    try {
        const [student] = await db.query('SELECT student_id FROM students WHERE user_id = ?', [req.user.user_id]);
        if (student.length === 0) return res.status(404).json({ success: false, message: 'Student not found.' });
        const [rows] = await db.query(`SELECT a.*, i.company_name, i.title, i.mode, i.paid_status, i.duration, u.name as faculty_name 
            FROM applications a JOIN internships i ON a.internship_id = i.internship_id 
            JOIN faculty f ON i.faculty_id = f.faculty_id JOIN users u ON f.user_id = u.user_id 
            WHERE a.student_id = ? ORDER BY a.applied_at DESC`, [student[0].student_id]);
        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const getAllApplications = async (req, res) => {
    try {
        const { status, year, faculty_id } = req.query;
        let query = `SELECT a.*, i.company_name, i.title, i.mode, i.paid_status, i.duration,
            u_s.name as student_name, s.roll_number, s.branch, s.year as student_year,
            u_f.name as faculty_name
            FROM applications a 
            JOIN internships i ON a.internship_id = i.internship_id 
            JOIN students s ON a.student_id = s.student_id 
            JOIN users u_s ON s.user_id = u_s.user_id
            JOIN faculty f ON i.faculty_id = f.faculty_id 
            JOIN users u_f ON f.user_id = u_f.user_id
            WHERE 1=1`;
        const params = [];
        if (status) { query += ' AND a.status = ?'; params.push(status); }
        if (year) { query += ' AND s.year = ?'; params.push(year); }
        if (faculty_id) { query += ' AND f.faculty_id = ?'; params.push(faculty_id); }
        query += ' ORDER BY a.applied_at DESC';
        const [rows] = await db.query(query, params);
        res.json({ success: true, data: rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const updateApplicationStatus = async (req, res) => {
    const { status, remarks } = req.body;
    try {
        await db.query('UPDATE applications SET status = ?, remarks = ? WHERE application_id = ?', [status, remarks || null, req.params.id]);
        res.json({ success: true, message: 'Status updated.' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const uploadOfferLetter = async (req, res) => {
    const { application_id } = req.body;
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });
    try {
        await db.query('UPDATE applications SET offer_letter = ? WHERE application_id = ?', [req.file.filename, application_id]);
        res.json({ success: true, message: 'Offer letter uploaded.', filename: req.file.filename });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

module.exports = { applyForInternship, getStudentApplications, getAllApplications, updateApplicationStatus, uploadOfferLetter };
