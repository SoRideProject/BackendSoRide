const pool = require('../db');
exports.register = async (req, res) => {
  const { license_no } = req.body || {};
  if (typeof license_no !== 'string' || !/^[0-9]{8}$/.test(license_no)) return res.status(400).json({ error: 'Enter an 8-digit driving licence number.' });
  try {
    const [result] = await pool.execute('INSERT INTO Driver (student_id, license_no) VALUES (?, ?)', [req.studentId, license_no.trim()]);
    res.status(201).json({ driver_id: result.insertId, driver_status: 'pending' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Driver profile already registered. Your licence number cannot be changed here.' });
    throw error;
  }
};
exports.me = async (req, res) => {
  const [rows] = await pool.execute('SELECT driver_id, student_id, license_no, driver_status FROM Driver WHERE student_id = ?', [req.studentId]);
  if (!rows.length) return res.status(404).json({ error: 'Driver profile not found' });
  res.json(rows[0]);
};
