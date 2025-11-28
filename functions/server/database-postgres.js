const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const initDb = () => {
    console.log('Initializing database...');

    // Users table
    pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            username VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role VARCHAR(50) NOT NULL,
            full_name VARCHAR(255),
            assigned_lat DECIMAL(10, 8),
            assigned_lng DECIMAL(11, 8),
            allowed_radius_meters INTEGER DEFAULT 50
        )
    `).catch(err => console.error('Error creating users table:', err));

    // Attendance table
    pool.query(`
        CREATE TABLE IF NOT EXISTS attendance (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL,
            check_in_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            check_out_time TIMESTAMP,
            check_in_lat DECIMAL(10, 8),
            check_in_lng DECIMAL(11, 8),
            check_out_lat DECIMAL(10, 8),
            check_out_lng DECIMAL(11, 8),
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
    `).catch(err => console.error('Error creating attendance table:', err));

    // Create default admin user
    const bcrypt = require('bcryptjs');
    const defaultPassword = bcrypt.hashSync('admin123', 10);

    pool.query(`
        INSERT INTO users (username, password, role, full_name)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (username) DO NOTHING
    `, ['admin', defaultPassword, 'admin', 'Administrator'])
        .then(() => console.log('Database initialized.'))
        .catch(err => console.error('Error creating admin user:', err));
};

module.exports = { pool, initDb };
