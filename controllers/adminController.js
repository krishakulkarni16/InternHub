const db = require('../config/db');
const bcrypt = require('bcryptjs');

const addFaculty = async (req, res) => {
    const { name, email, password, department, designation, phone } = req.body;
    if (!name || !email || !password) return res.status(400).json({ success: false, message: 'Name, email and password are required.' });
    try {
        const [existing] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) return res.status(409).json({ success: false, message: 'Email already registered.' });
        const hashed = await bcrypt.hash(password, 10);
        const [userResult] = await db.query('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, "faculty")', [name, email, hashed]);
        await db.query('INSERT INTO faculty (user_id, department, designation, phone) VALUES (?, ?, ?, ?)', [userResult.insertId, department || null, designation || null, phone || null]);
        res.status(201).json({ success: true, message: 'Faculty account created successfully.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const getDashboardStats = async (req, res) => {
    try {
        const [[{ totalStudents }]] = await db.query('SELECT COUNT(*) as totalStudents FROM students');
        const [[{ totalFaculty }]] = await db.query('SELECT COUNT(*) as totalFaculty FROM faculty');
        const [[{ totalInternships }]] = await db.query('SELECT COUNT(*) as totalInternships FROM internships WHERE is_active = TRUE');
        const [[{ totalApplications }]] = await db.query('SELECT COUNT(*) as totalApplications FROM applications');
        const [[{ completedInternships }]] = await db.query('SELECT COUNT(*) as completedInternships FROM applications WHERE status = "completed"');
        const [[{ pendingApplications }]] = await db.query('SELECT COUNT(*) as pendingApplications FROM applications WHERE status = "applied"');
        const [recentApplications] = await db.query(`SELECT a.application_id, u.name as student_name, i.company_name, i.title, a.status, a.applied_at 
            FROM applications a JOIN students s ON a.student_id = s.student_id JOIN users u ON s.user_id = u.user_id 
            JOIN internships i ON a.internship_id = i.internship_id ORDER BY a.applied_at DESC LIMIT 5`);
        res.json({ success: true, data: { totalStudents, totalFaculty, totalInternships, totalApplications, completedInternships, pendingApplications, recentApplications } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const getAllStudents = async (req, res) => {
    try {
        const [rows] = await db.query(`SELECT s.*, u.name, u.email, u.created_at FROM students s JOIN users u ON s.user_id = u.user_id ORDER BY u.name`);
        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const getAllFaculty = async (req, res) => {
    try {
        const [rows] = await db.query(`SELECT f.*, u.name, u.email, u.created_at FROM faculty f JOIN users u ON f.user_id = u.user_id ORDER BY u.name`);
        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const deleteUser = async (req, res) => {
    try {
        await db.query('DELETE FROM users WHERE user_id = ? AND role != "admin"', [req.params.id]);
        res.json({ success: true, message: 'User deleted.' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const generateReport = async (req, res) => {
    try {
        const { paid_status, mode, duration, year, status } = req.query;
        let query = `SELECT a.application_id, u_s.name as student_name, s.roll_number, s.branch, s.year as student_year,
            i.company_name, i.title, i.paid_status, i.mode, i.duration,
            a.status as application_status, a.applied_at, a.updated_at,
            u_f.name as faculty_name
            FROM applications a 
            JOIN students s ON a.student_id = s.student_id 
            JOIN users u_s ON s.user_id = u_s.user_id
            JOIN internships i ON a.internship_id = i.internship_id 
            JOIN faculty f ON i.faculty_id = f.faculty_id 
            JOIN users u_f ON f.user_id = u_f.user_id
            WHERE 1=1`;
        const params = [];
        if (paid_status) { query += ' AND i.paid_status = ?'; params.push(paid_status); }
        if (mode) { query += ' AND i.mode = ?'; params.push(mode); }
        if (duration) { query += ' AND i.duration LIKE ?'; params.push(`%${duration}%`); }
        if (year) { query += ' AND s.year = ?'; params.push(year); }
        if (status) { query += ' AND a.status = ?'; params.push(status); }
        query += ' ORDER BY a.applied_at DESC';
        const [rows] = await db.query(query, params);

        // Summary stats
        const total = rows.length;
        const completed = rows.filter(r => r.application_status === 'completed').length;
        const selected = rows.filter(r => r.application_status === 'selected').length;
        const paid = rows.filter(r => r.paid_status === 'paid').length;
        const online = rows.filter(r => r.mode === 'online').length;

        res.json({ success: true, data: rows, summary: { total, completed, selected, paid, online } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const getAllInternshipsAdmin = async (req, res) => {
    try {
        const [rows] = await db.query(`SELECT i.*, u.name as faculty_name, f.department,
            (SELECT COUNT(*) FROM applications a WHERE a.internship_id = i.internship_id) as application_count
            FROM internships i JOIN faculty f ON i.faculty_id = f.faculty_id JOIN users u ON f.user_id = u.user_id 
            ORDER BY i.created_at DESC`);
        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

module.exports = { getDashboardStats, getAllStudents, getAllFaculty, addFaculty, deleteUser, generateReport, getAllInternshipsAdmin };