const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../database-postgres');

const router = express.Router();

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
    // In production, implement proper JWT verification
    next();
};

router.post('/staff', isAdmin, async (req, res) => {
    const { username, password, full_name, assigned_lat, assigned_lng, allowed_radius_meters } = req.body;

    try {
        const hashedPassword = bcrypt.hashSync(password, 10);
        const result = await pool.query(
            `INSERT INTO users (username, password, role, full_name, assigned_lat, assigned_lng, allowed_radius_meters)
             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
            [username, hashedPassword, 'staff', full_name, assigned_lat, assigned_lng, allowed_radius_meters || 50]
        );

        res.json({ id: result.rows[0].id, message: 'Staff created successfully' });
    } catch (error) {
        if (error.code === '23505') { // Unique violation
            res.status(400).json({ error: 'Username already exists' });
        } else {
            res.status(500).json({ error: error.message });
        }
    }
});

router.get('/staff', isAdmin, async (req, res) => {
    try {
        const result = await pool.query(`SELECT id, username, full_name, assigned_lat, assigned_lng, allowed_radius_meters FROM users WHERE role = 'staff'`);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.put('/staff/:id', isAdmin, async (req, res) => {
    const { id } = req.params;
    const { username, password, full_name, assigned_lat, assigned_lng, allowed_radius_meters } = req.body;

    try {
        const staff = await pool.query(`SELECT * FROM users WHERE id = $1 AND role = 'staff'`, [id]);
        if (staff.rows.length === 0) {
            return res.status(404).json({ error: 'Staff not found' });
        }

        let updates = [];
        let values = [];
        let paramCount = 1;

        if (username) {
            updates.push(`username = $${paramCount++}`);
            values.push(username);
        }
        if (password) {
            updates.push(`password = $${paramCount++}`);
            values.push(bcrypt.hashSync(password, 10));
        }
        if (full_name) {
            updates.push(`full_name = $${paramCount++}`);
            values.push(full_name);
        }
        if (assigned_lat !== undefined) {
            updates.push(`assigned_lat = $${paramCount++}`);
            values.push(assigned_lat);
        }
        if (assigned_lng !== undefined) {
            updates.push(`assigned_lng = $${paramCount++}`);
            values.push(assigned_lng);
        }
        if (allowed_radius_meters !== undefined) {
            updates.push(`allowed_radius_meters = $${paramCount++}`);
            values.push(allowed_radius_meters);
        }

        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        values.push(id);
        await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${paramCount}`, values);

        res.json({ message: 'Staff updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/staff/:id', isAdmin, async (req, res) => {
    const { id } = req.params;

    try {
        const staff = await pool.query(`SELECT * FROM users WHERE id = $1 AND role = 'staff'`, [id]);
        if (staff.rows.length === 0) {
            return res.status(404).json({ error: 'Staff not found' });
        }

        // Delete attendance records first (or use CASCADE)
        await pool.query('DELETE FROM attendance WHERE user_id = $1', [id]);
        await pool.query('DELETE FROM users WHERE id = $1', [id]);

        res.json({ message: 'Staff deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/attendance', isAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT a.*, u.full_name 
            FROM attendance a 
            JOIN users u ON a.user_id = u.id 
            ORDER BY a.check_in_time DESC
        `);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/attendance/:id', isAdmin, async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query('DELETE FROM attendance WHERE id = $1', [id]);

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Attendance record not found' });
        }

        res.json({ message: 'Attendance record deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
