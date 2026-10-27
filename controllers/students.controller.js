const pool = require('../db');
exports.me = async (req, res) => {
  const [rows] = await pool.execute('SELECT student_id, email, first_name, last_name, picture_url, phone FROM Student WHERE student_id = ?', [req.studentId]);
  if (!rows.length) return res.status(404).json({ error: 'Student not found' });
  res.json(rows[0]);
};
exports.updateMe = async (req, res) => {
  const { phone } = req.body;
  if (phone !== null && (typeof phone !== 'string' || !/^\+?[0-9 -]{7,20}$/.test(phone))) return res.status(400).json({ error: 'Invalid phone' });
  await pool.execute('UPDATE Student SET phone = ? WHERE student_id = ?',
     [phone, req.studentId]); //req.studentId from jwt token
  res.json({ updated: true });
};
