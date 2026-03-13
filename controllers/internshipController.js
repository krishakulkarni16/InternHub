const db = require('../config/db');

const getAllInternships = async (req, res) => {
    try {
        const { paid_status, mode, duration, year } = req.query;
        let query = `SELECT i.*, u.name as faculty_name, f.department,
            (SELECT COUNT(*) FROM applications a WHERE a.internship_id = i.internship_id) as application_count
            FROM internships i 
            JOIN faculty f ON i.faculty_id = f.faculty_id 
            JOIN users u ON f.user_id = u.user_id 
            WHERE i.is_active = TRUE`;
        const params = [];
        if (paid_status) { query += ' AND i.paid_status = ?'; params.push(paid_status); }
        if (mode) { query += ' AND i.mode = ?'; params.push(mode); }
        if (duration) { query += ' AND i.duration = ?'; params.push(duration); }
        query += ' ORDER BY i.created_at DESC';
        const [rows] = await db.query(query, params);
        res.json({ success: true, data: rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const getInternshipById = async (req, res) => {
    try {
        const [rows] = await db.query(`SELECT i.*, u.name as faculty_name, f.department FROM internships i 
            JOIN faculty f ON i.faculty_id = f.faculty_id JOIN users u ON f.user_id = u.user_id 
            WHERE i.internship_id = ?`, [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ success: false, message: 'Internship not found.' });
        res.json({ success: true, data: rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const createInternship = async (req, res) => {
    const { company_name, title, eligibility, duration, paid_status, mode, description, stipend, location, deadline } = req.body;
    if (!company_name || !title || !paid_status || !mode) return res.status(400).json({ success: false, message: 'Required fields missing.' });
    try {
        let [faculty] = await db.query('SELECT faculty_id FROM faculty WHERE user_id = ?', [req.user.user_id]);
        if (faculty.length === 0 && req.user.role === 'admin') {
            [faculty] = await db.query('SELECT faculty_id FROM faculty LIMIT 1');
        }
        if (faculty.length === 0) return res.status(403).json({ success: false, message: 'Faculty profile not found.' });
        const faculty_id = faculty[0].faculty_id;
        const [result] = await db.query(`INSERT INTO internships (faculty_id, company_name, title, eligibility, duration, paid_status, mode, description, stipend, location, deadline) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [faculty_id, company_name, title, eligibility, duration, paid_status, mode, description, stipend, location, deadline || null]);
        res.status(201).json({ success: true, message: 'Internship posted.', internship_id: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const updateInternship = async (req, res) => {
    const { company_name, title, eligibility, duration, paid_status, mode, description, stipend, location, deadline, is_active } = req.body;
    try {
        const [intern] = await db.query(`SELECT i.* FROM internships i JOIN faculty f ON i.faculty_id = f.faculty_id WHERE i.internship_id = ? AND f.user_id = ?`, [req.params.id, req.user.user_id]);
        if (intern.length === 0 && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Not authorized.' });
        await db.query(`UPDATE internships SET company_name=?, title=?, eligibility=?, duration=?, paid_status=?, mode=?, description=?, stipend=?, location=?, deadline=?, is_active=? WHERE internship_id=?`,
            [company_name, title, eligibility, duration, paid_status, mode, description, stipend, location, deadline || null, is_active !== undefined ? is_active : 1, req.params.id]);
        res.json({ success: true, message: 'Internship updated.' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const deleteInternship = async (req, res) => {
    try {
        await db.query('UPDATE internships SET is_active = FALSE WHERE internship_id = ?', [req.params.id]);
        res.json({ success: true, message: 'Internship deleted.' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

const getFacultyInternships = async (req, res) => {
    try {
        const [faculty] = await db.query('SELECT faculty_id FROM faculty WHERE user_id = ?', [req.user.user_id]);
        if (faculty.length === 0) return res.status(404).json({ success: false, message: 'Faculty not found.' });
        const [rows] = await db.query(`SELECT i.*, (SELECT COUNT(*) FROM applications a WHERE a.internship_id = i.internship_id) as application_count FROM internships i WHERE i.faculty_id = ? ORDER BY i.created_at DESC`, [faculty[0].faculty_id]);
        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

module.exports = { getAllInternships, getInternshipById, createInternship, updateInternship, deleteInternship, getFacultyInternships };
