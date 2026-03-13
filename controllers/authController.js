const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'ims_secret_key_2024';

/* =========================
   REGISTER
========================= */

const register = async (req, res) => {

    const {
        name,
        email,
        password,
        role,
        branch,
        year,
        roll_number,
        phone,
        department,
        designation
    } = req.body;

    if (!name || !email || !password || !role) {
        return res.status(400).json({
            success: false,
            message: 'Required fields missing.'
        });
    }

    try {

        const cleanEmail = email.trim().toLowerCase();

        const [existing] = await db.query(
            'SELECT * FROM users WHERE email = ?',
            [cleanEmail]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Email already registered.'
            });
        }

        const hashedPassword = await bcrypt.hash(password.trim(), 10);

        const [result] = await db.query(
            'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
            [name.trim(), cleanEmail, hashedPassword, role]
        );

        const userId = result.insertId;

        if (role === 'student') {

            await db.query(
                `INSERT INTO students (user_id, roll_number, branch, year, phone)
                 VALUES (?, ?, ?, ?, ?)`,
                [
                    userId,
                    roll_number || null,
                    branch || null,
                    year || 'SE',
                    phone || null
                ]
            );

        } else if (role === 'faculty') {

            await db.query(
                `INSERT INTO faculty (user_id, department, designation, phone)
                 VALUES (?, ?, ?, ?)`,
                [
                    userId,
                    department || null,
                    designation || null,
                    phone || null
                ]
            );
        }

        res.status(201).json({
            success: true,
            message: 'Registration successful.'
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            message: 'Server error.'
        });
    }
};


/* =========================
   LOGIN
========================= */

const login = async (req, res) => {

    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password?.trim();

    if (!email || !password) {

        return res.status(400).json({
            success: false,
            message: 'Email and password required.'
        });

    }

    try {

        const [users] = await db.query(
            'SELECT * FROM users WHERE LOWER(email) = ?',
            [email]
        );

        if (users.length === 0) {

            return res.status(401).json({
                success: false,
                message: 'Invalid credentials.'
            });

        }

        const user = users[0];

        const match = await bcrypt.compare(password, user.password);

        if (!match) {

            return res.status(401).json({
                success: false,
                message: 'Invalid credentials.'
            });

        }

        let profileId = null;

        if (user.role === 'student') {

            const [s] = await db.query(
                'SELECT student_id FROM students WHERE user_id = ?',
                [user.user_id]
            );

            if (s.length > 0) profileId = s[0].student_id;

        }

        if (user.role === 'faculty') {

            const [f] = await db.query(
                'SELECT faculty_id FROM faculty WHERE user_id = ?',
                [user.user_id]
            );

            if (f.length > 0) profileId = f[0].faculty_id;

        }

        const token = jwt.sign(
            {
                user_id: user.user_id,
                email: user.email,
                role: user.role,
                name: user.name,
                profileId
            },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.json({
            success: true,
            token,
            user: {
                user_id: user.user_id,
                name: user.name,
                email: user.email,
                role: user.role,
                profileId
            }
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            message: 'Server error.'
        });
    }
};


/* =========================
   CHANGE PASSWORD
========================= */

const changePassword = async (req, res) => {

    const { current_password, new_password } = req.body;

    try {

        const [users] = await db.query(
            'SELECT * FROM users WHERE user_id = ?',
            [req.user.user_id]
        );

        if (users.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'User not found.'
            });

        }

        const match = await bcrypt.compare(
            current_password,
            users[0].password
        );

        if (!match) {

            return res.status(401).json({
                success: false,
                message: 'Current password incorrect.'
            });

        }

        const hashed = await bcrypt.hash(new_password, 10);

        await db.query(
            'UPDATE users SET password = ? WHERE user_id = ?',
            [hashed, req.user.user_id]
        );

        res.json({
            success: true,
            message: 'Password changed successfully.'
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            message: 'Server error.'
        });

    }
};


module.exports = {
    register,
    login,
    changePassword
};