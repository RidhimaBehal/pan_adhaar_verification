const mysql = require('mysql2/promise');

const connectionString = {
    DATABASE_HOST: 'localhost',
    DATABASE_PASSWORD: 'system@123',
    DATABASE_USER: 'root',
    DATABASE: 'pan_adhar'
}

const { DATABASE_HOST, DATABASE_USER, DATABASE_PASSWORD, DATABASE } = connectionString;

// Create connection pools
const pool = mysql.createPool({
    host: DATABASE_HOST,
    user: DATABASE_USER,
    password: DATABASE_PASSWORD,
    database: DATABASE,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = { pool };
