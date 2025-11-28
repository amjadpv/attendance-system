const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb, admin } = require('../firebase-config');

const router = express.Router();

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
    // In production, implement proper JWT verification
    next();
};

// Create staff
router.post('/staff', isAdmin, async (req, res) => {
    const { username, password, full_name, assigned_lat, assigned_lng, allowed_radius_meters } = req.body;

    try {
        const db = getDb();
        const usersRef = db.collection('users');

        // Check if username exists
        const existingUser = await usersRef.where('username', '==', username).get();
        if (!existingUser.empty) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        const hashedPassword = bcrypt.hashSync(password, 10);
        const docRef = await usersRef.add({
            username,
            password: hashedPassword,
            role: 'staff',
            full_name,
            assigned_lat: parseFloat(assigned_lat),
            assigned_lng: parseFloat(assigned_lng),
            allowed_radius_meters: allowed_radius_meters || 50,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });

        res.json({ id: docRef.id, message: 'Staff created successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all staff
router.get('/staff', isAdmin, async (req, res) => {
    try {
        const db = getDb();
        const snapshot = await db.collection('users').where('role', '==', 'staff').get();

        const staff = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            // Don't send password to client
            delete data.password;
            staff.push({ id: doc.id, ...data });
        });

        res.json(staff);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update staff
router.put('/staff/:id', isAdmin, async (req, res) => {
    const { id } = req.params;
    const { username, password, full_name, assigned_lat, assigned_lng, allowed_radius_meters } = req.body;

    try {
        const db = getDb();
        const staffRef = db.collection('users').doc(id);
        const doc = await staffRef.get();

        if (!doc.exists || doc.data().role !== 'staff') {
            return res.status(404).json({ error: 'Staff not found' });
        }

        const updates = {};
        if (username) updates.username = username;
        if (password) updates.password = bcrypt.hashSync(password, 10);
        if (full_name) updates.full_name = full_name;
        if (assigned_lat !== undefined) updates.assigned_lat = parseFloat(assigned_lat);
        if (assigned_lng !== undefined) updates.assigned_lng = parseFloat(assigned_lng);
        if (allowed_radius_meters !== undefined) updates.allowed_radius_meters = allowed_radius_meters;

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        updates.updatedAt = admin.firestore.FieldValue.serverTimestamp();
        await staffRef.update(updates);

        res.json({ message: 'Staff updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete staff
router.delete('/staff/:id', isAdmin, async (req, res) => {
    const { id } = req.params;

    try {
        const db = getDb();
        const staffRef = db.collection('users').doc(id);
        const doc = await staffRef.get();

        if (!doc.exists || doc.data().role !== 'staff') {
            return res.status(404).json({ error: 'Staff not found' });
        }

        // Delete all attendance records for this staff
        const attendanceSnapshot = await db.collection('attendance')
            .where('user_id', '==', id)
            .get();

        const batch = db.batch();
        attendanceSnapshot.forEach(doc => {
            batch.delete(doc.ref);
        });
        batch.delete(staffRef);
        await batch.commit();

        res.json({ message: 'Staff deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get attendance logs
router.get('/attendance', isAdmin, async (req, res) => {
    try {
        const db = getDb();
        const snapshot = await db.collection('attendance')
            .orderBy('check_in_time', 'desc')
            .get();

        const logs = [];
        for (const doc of snapshot.docs) {
            const data = doc.data();
            // Get user info
            const userDoc = await db.collection('users').doc(data.user_id).get();
            const userData = userDoc.exists ? userDoc.data() : {};

            logs.push({
                id: doc.id,
                ...data,
                full_name: userData.full_name || 'Unknown',
                check_in_time: data.check_in_time?.toDate?.() || data.check_in_time,
                check_out_time: data.check_out_time?.toDate?.() || data.check_out_time
            });
        }

        res.json(logs);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete attendance log
router.delete('/attendance/:id', isAdmin, async (req, res) => {
    const { id } = req.params;

    try {
        const db = getDb();
        const docRef = db.collection('attendance').doc(id);
        const doc = await docRef.get();

        if (!doc.exists) {
            return res.status(404).json({ error: 'Attendance record not found' });
        }

        await docRef.delete();
        res.json({ message: 'Attendance record deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
