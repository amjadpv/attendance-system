const express = require('express');
const { getDb, admin } = require('../firebase-config');

const router = express.Router();

// Get profile
router.get('/profile', async (req, res) => {
    const { user_id } = req.query;
    try {
        const db = getDb();
        const doc = await db.collection('users').doc(user_id).get();

        if (!doc.exists) {
            return res.status(404).json({ error: 'User not found' });
        }

        const userData = doc.data();
        res.json({
            id: doc.id,
            username: userData.username,
            full_name: userData.full_name,
            assigned_lat: userData.assigned_lat,
            assigned_lng: userData.assigned_lng,
            allowed_radius_meters: userData.allowed_radius_meters
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get check-in status
router.get('/status', async (req, res) => {
    const { user_id } = req.query;
    try {
        const db = getDb();
        const snapshot = await db.collection('attendance')
            .where('user_id', '==', user_id)
            .where('check_out_time', '==', null)
            .orderBy('check_in_time', 'desc')
            .limit(1)
            .get();

        if (!snapshot.empty) {
            const data = snapshot.docs[0].data();
            res.json({
                isCheckedIn: true,
                checkInTime: data.check_in_time?.toDate?.() || data.check_in_time
            });
        } else {
            res.json({ isCheckedIn: false, checkInTime: null });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Check in
router.post('/check-in', async (req, res) => {
    const { user_id, location_lat, location_lng } = req.body;

    try {
        const db = getDb();

        // Check if already checked in
        const activeCheckIn = await db.collection('attendance')
            .where('user_id', '==', user_id)
            .where('check_out_time', '==', null)
            .limit(1)
            .get();

        if (!activeCheckIn.empty) {
            return res.status(400).json({ error: 'Already checked in. Please check out first.' });
        }

        const docRef = await db.collection('attendance').add({
            user_id,
            check_in_time: admin.firestore.FieldValue.serverTimestamp(),
            check_in_lat: parseFloat(location_lat),
            check_in_lng: parseFloat(location_lng),
            check_out_time: null,
            check_out_lat: null,
            check_out_lng: null
        });

        res.json({ id: docRef.id, message: 'Checked in successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Check out
router.post('/check-out', async (req, res) => {
    const { user_id, location_lat, location_lng } = req.body;

    try {
        const db = getDb();

        // Find active check-in
        const activeCheckIn = await db.collection('attendance')
            .where('user_id', '==', user_id)
            .where('check_out_time', '==', null)
            .orderBy('check_in_time', 'desc')
            .limit(1)
            .get();

        if (activeCheckIn.empty) {
            return res.status(400).json({ error: 'No active check-in found. Please check in first.' });
        }

        const docRef = activeCheckIn.docs[0].ref;
        await docRef.update({
            check_out_time: admin.firestore.FieldValue.serverTimestamp(),
            check_out_lat: parseFloat(location_lat),
            check_out_lng: parseFloat(location_lng)
        });

        res.json({ message: 'Checked out successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
