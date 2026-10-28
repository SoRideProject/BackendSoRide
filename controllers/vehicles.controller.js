const pool = require('../db');
const { positiveInt, text } = require('../middleware/validate');
exports.create = async (req, res) => {
  const { plate_number, model, color, seat_capacity } = req.body;
  if (!text(plate_number, 20) || !text(model, 100) || !text(color, 50) || !positiveInt(seat_capacity) || Number(seat_capacity) > 6) return res.status(400).json({ error: 'Invalid vehicle details' });
  const [drivers] = await pool.execute("SELECT driver_id FROM Driver WHERE student_id = ? AND driver_status = 'approved'", [req.studentId]);
  if (!drivers.length) return res.status(403).json({ error: 'Approved driver profile required' });
  const [result] = await pool.execute('INSERT INTO Vehicle (driver_id, plate_number, model, color, seat_capacity) VALUES (?, ?, ?, ?, ?)', [drivers[0].driver_id, plate_number.trim(), model.trim(), color.trim(), Number(seat_capacity)]);
  res.status(201).json({ vehicle_id: result.insertId });
};
exports.mine = async (req, res) => {
  const [rows] = await pool.execute('SELECT v.* FROM Vehicle v JOIN Driver d ON d.driver_id = v.driver_id WHERE d.student_id = ? ORDER BY v.vehicle_id DESC', [req.studentId]);
  res.json(rows);
};

// Allow color corrections on trip vehicles while preserving their identity and capacity.
exports.update = async (req, res) => {
  const { plate_number, model, color, seat_capacity } = req.body;
  if (!positiveInt(req.params.id) || !text(plate_number, 20) || !text(model, 100) || !text(color, 50) || !positiveInt(seat_capacity) || Number(seat_capacity) > 6) return res.status(400).json({ error: 'Enter vehicle details with 1 to 6 passenger seats.' });
  const [result] = await pool.execute(`UPDATE Vehicle v JOIN Driver d ON d.driver_id = v.driver_id
    SET v.plate_number = ?, v.model = ?, v.color = ?, v.seat_capacity = ?
    WHERE v.vehicle_id = ? AND d.student_id = ? AND d.driver_status = 'approved'
    AND (NOT EXISTS (SELECT 1 FROM Ride r WHERE r.vehicle_id = v.vehicle_id)
      OR (BINARY v.plate_number = BINARY ? AND BINARY v.model = BINARY ? AND v.seat_capacity = ?))`,
  [plate_number.trim(), model.trim(), color.trim(), Number(seat_capacity), req.params.id, req.studentId,
    plate_number.trim(), model.trim(), Number(seat_capacity)]);
  if (!result.affectedRows) return res.status(409).json({ error: 'Unable to save. You must own this vehicle and be an approved driver. For vehicles used in trips, only the color can change; keep the plate, model and passenger capacity unchanged.' });
  res.json({ updated: true });
};
exports.remove = async (req, res) => {
  if (!positiveInt(req.params.id)) return res.status(400).json({ error: 'Invalid vehicle ID' });
  try {
    const [result] = await pool.execute(`DELETE v FROM Vehicle v JOIN Driver d ON d.driver_id = v.driver_id
      WHERE v.vehicle_id = ? AND d.student_id = ?
      AND NOT EXISTS (SELECT 1 FROM Ride r WHERE r.vehicle_id = v.vehicle_id)`, [req.params.id, req.studentId]);
    if (!result.affectedRows) return res.status(409).json({ error: 'Vehicle not found or already used in a trip. Trip vehicles must be retained.' });
    res.json({ deleted: true });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') return res.status(409).json({ error: 'This vehicle is used in a trip and cannot be removed.' });
    throw error;
  }
};
