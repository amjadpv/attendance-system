const admin = require('firebase-admin');
const bcrypt = require('bcryptjs');

// Initialize Firebase Admin
let db;

const initFirebase = () => {
    try {
        // For local development, use service account
        if (process.env.NODE_ENV !== 'production') {
            const serviceAccount = require('../firebase-service-account.json');
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
        } else {
            // For production, use environment variables
            admin.initializeApp({
                credential: admin.credential.cert({
                    projectId: process.env.FIREBASE_PROJECT_ID,
                    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
                })
            });
        }

        db = admin.firestore();
        console.log('✅ Firebase initialized successfully');

        // Create default admin user if not exists
        createDefaultAdmin();
    } catch (error) {
        console.error('❌ Firebase initialization error:', error.message);
    }
};

const createDefaultAdmin = async () => {
    try {
        const usersRef = db.collection('users');
        const adminQuery = await usersRef.where('username', '==', 'admin').get();

        if (adminQuery.empty) {
            const hashedPassword = bcrypt.hashSync('admin123', 10);
            await usersRef.add({
                username: 'admin',
                password: hashedPassword,
                role: 'admin',
                full_name: 'Administrator',
                createdAt: admin.firestore.FieldValue.serverTimestamp()
            });
            console.log('✅ Default admin user created');
        }
    } catch (error) {
        console.error('❌ Error creating admin user:', error.message);
    }
};

const getDb = () => {
    if (!db) {
        throw new Error('Database not initialized. Call initFirebase() first.');
    }
    return db;
};

module.exports = { initFirebase, getDb, admin };
