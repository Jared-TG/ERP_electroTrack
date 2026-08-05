const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:     process.env.DB_HOST || 'localhost',
  user:     process.env.DB_USER || 'erp_admin',
  password: process.env.DB_PASS || 'erp_password_2026',
  database: process.env.DB_NAME || 'erp_tiline_db',
  port:     parseInt(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
  multipleStatements: true
});

module.exports = pool;
