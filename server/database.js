const db = require('better-sqlite3')('attendance.db');

const initDb = () => {
  // Users table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT CHECK(role IN ('admin', 'staff')) NOT NULL,
      full_name TEXT NOT NULL,
      assigned_lat REAL,
      assigned_lng REAL,
      allowed_radius_meters INTEGER DEFAULT 50
    )
  `).run();

  // Attendance table - drop and recreate with new schema
  db.prepare(`DROP TABLE IF EXISTS attendance`).run();
  db.prepare(`
    CREATE TABLE attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      check_in_time DATETIME DEFAULT CURRENT_TIMESTAMP,
      check_out_time DATETIME,
      check_in_lat REAL,
      check_in_lng REAL,
      check_out_lat REAL,
      check_out_lng REAL,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `).run();

  // Create default admin if not exists
  const admin = db.prepare("SELECT * FROM users WHERE role = 'admin'").get();
  if (!admin) {
    const bcrypt = require('bcryptjs');
    const hash = bcrypt.hashSync('admin123', 10);
    db.prepare("INSERT INTO users (username, password, role, full_name) VALUES (?, ?, ?, ?)").run('admin', hash, 'admin', 'Administrator');
    console.log('Default admin created: admin / admin123');
  }

  console.log('Database initialized.');
};

module.exports = { db, initDb };
