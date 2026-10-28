const pool = require('../db');
const { text } = require('../middleware/validate');
function validPaymentUrl(value) {
  if (value == null || value === '') return true;
  if (typeof value !== 'string' || value.length > 500) return false;
  try { return ['https:', 'http:'].includes(new URL(value).protocol); } catch (_) { return false; }
}
exports.register = async (req, res) => {
  const { license_no, payment_qr_url } = req.body;
  if (!text(license_no, 50) || !validPaymentUrl(payment_qr_url)) return res.status(400).json({ error: 'Invalid driver details' });
  const [result] = await pool.execute('INSERT INTO Driver (student_id, license_no, payment_qr_url) VALUES (?, ?, ?)', [req.studentId, license_no.trim(), payment_qr_url || null]);
  res.status(201).json({ driver_id: result.insertId, driver_status: 'pending' });
};
exports.me = async (req, res) => {
  const [rows] = await pool.execute('SELECT driver_id, student_id, license_no, driver_status, payment_qr_url FROM Driver WHERE student_id = ?', [req.studentId]);
  if (!rows.length) return res.status(404).json({ error: 'Driver profile not found' });
  res.json(rows[0]);
};

// Licence changes require review again; suspended accounts cannot self-reactivate.
exports.update = async (req, res) => {
  const { license_no, payment_qr_url } = req.body;
  if (!text(license_no, 50) || !validPaymentUrl(payment_qr_url)) return res.status(400).json({ error: 'Enter a licence number and a valid HTTP(S) payment QR URL.' });
  const [result] = await pool.execute(`UPDATE Driver SET
    driver_status = CASE WHEN license_no <> ? AND driver_status <> 'suspended' THEN 'pending' ELSE driver_status END,
    license_no = ?, payment_qr_url = ? WHERE student_id = ?`,
  [license_no.trim(), license_no.trim(), payment_qr_url || null, req.studentId]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Driver profile not found' });
  return exports.me(req, res);
};
