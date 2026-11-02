require('dotenv').config();
const mysql = require('mysql2/promise');

// One shared pool for all controllers. Transactions must use one acquired connection.
const pool = mysql.createPool({
  host: process.env.DB_HOST ,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true
});
module.exports = pool;
