const pool = require('../db');
const { positiveInt, text } = require('../middleware/validate');
exports.create = async (req, res) => {
  const { plate_number, model, seat_capacity } = req.body;
  if (!text(plate_number, 20) || !text(model, 100) || !positiveInt(seat_capacity) || Number(seat_capacity) > 20) return res.status(400).json({ error: 'Invalid vehicle details' });
  const [drivers] = await pool.execute("SELECT driver_id FROM Driver WHERE student_id = ? AND driver_status = 'approved'", [req.studentId]);
  if (!drivers.length) return res.status(403).json({ error: 'Approved driver profile required' });
  const [result] = await pool.execute('INSERT INTO Vehicle (driver_id, plate_number, model, seat_capacity) VALUES (?, ?, ?, ?)', [drivers[0].driver_id, plate_number.trim(), model.trim(), Number(seat_capacity)]);
  res.status(201).json({ vehicle_id: result.insertId });
};
exports.mine = async (req, res) => {
  const [rows] = await pool.execute('SELECT v.* FROM Vehicle v JOIN Driver d ON d.driver_id = v.driver_id WHERE d.student_id = ? ORDER BY v.vehicle_id DESC', [req.studentId]);
  res.json(rows);
};
