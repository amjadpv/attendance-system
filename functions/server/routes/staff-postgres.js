const express = require('express');
const { pool } = require('../database-postgres');

const router = express.Router();

router.get('/profile', async (req, res) => {
    const { user_id } = req.query;
    try {
        const result = await pool.query(`SELECT id, username, full_name, assigned_lat, assigned_lng, allowed_radius_meters FROM users WHERE id = $1`, [user_id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/status', async (req, res) => {
    const { user_id } = req.query;
    try {
        const result = await pool.query(
            `SELECT * FROM attendance 
             WHERE user_id = $1 AND check_out_time IS NULL
             ORDER BY check_in_time DESC
             LIMIT 1`,
            [user_id]
        );

        if (result.rows.length > 0) {
            res.json({ isCheckedIn: true, check InTime: result.rows[0].check_in_time });
        } else {
            res.json({ isCheckedIn: false, checkInTime: null });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/check-in', async (req, res) => {
    const { user_id, location_lat, location_lng } = req.body;

    try {
        const activeCheckIn = await pool.query(
            `SELECT * FROM attendance 
             WHERE user_id = $1 AND check_out_time IS NULL
             ORDER BY check_in_time DESC
             LIMIT 1`,
            [user_id]
        );

        if (activeCheckIn.rows.length > 0) {
            return res.status(400).json({ error: 'Already checked in. Please check out first.' });
        }

        const result = await pool.query(
            `INSERT INTO attendance (user_id, check_in_lat, check_in_lng)
             VALUES ($1, $2, $3) RETURNING id`,
            [user_id, location_lat, location_lng]
        );

        res.json({ id: result.rows[0].id, message: 'Checked in successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/check-out', async (req, res) => {
    const { user_id, location_lat, location_lng } = req.body;

    try {
        const activeCheckIn = await pool.query(
            `SELECT * FROM attendance 
             WHERE user_id = $1 AND check_out_time IS NULL
             ORDER BY check_in_time DESC
             LIMIT 1`,
            [user_id]
        );

        if (activeCheckIn.rows.length === 0) {
            return res.status(400).json({ error: 'No active check-in found. Please check in first.' });
        }

        await pool.query(
            `UPDATE attendance 
             SET check_out_time = CURRENT_TIMESTAMP, check_out_lat = $1, check_out_lng = $2
             WHERE id = $3`,
            [location_lat, location_lng, activeCheckIn.rows[0].id]
        );

        res.json({ message: 'Checked out successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
