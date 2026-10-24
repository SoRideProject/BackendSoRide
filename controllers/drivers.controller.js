const pool = require('../db');
const { text } = require('../middleware/validate');
exports.register = async (req, res) => {
  const { license_no, payment_qr_url } = req.body;
  if (!text(license_no, 50) || (payment_qr_url != null && (typeof payment_qr_url !== 'string' || payment_qr_url.length > 500))) return res.status(400).json({ error: 'Invalid driver details' });
  const [result] = await pool.execute('INSERT INTO Driver (student_id, license_no, payment_qr_url) VALUES (?, ?, ?)', [req.studentId, license_no.trim(), payment_qr_url || null]);
  res.status(201).json({ driver_id: result.insertId, driver_status: 'pending' });
};
exports.me = async (req, res) => {
  const [rows] = await pool.execute('SELECT driver_id, student_id, license_no, driver_status, payment_qr_url FROM Driver WHERE student_id = ?', [req.studentId]);
  if (!rows.length) return res.status(404).json({ error: 'Driver profile not found' });
  res.json(rows[0]);
};
