const pool = require('../db');
const { positiveInt, text } = require('../middleware/validate');

// Allowed pickup locations.
const PICKUP_LOCATIONS = [
  '2B casa',
  'Kave',
  'Dcondo',
  'Modiz',
  'Rangsit Campus',
  'BKD Campus'
];

// Return up to 100 open, future rides with vehicle details.
// Optionally filter by an allowed pickup location.
// Show the earliest departures first.
exports.list = async (req, res) => {
  const { pick_up_location } = req.query;

  // A filter is optional, but must match an allowed location.
  if (
    pick_up_location !== undefined &&
    !PICKUP_LOCATIONS.includes(pick_up_location)
  ) {
    return res.status(400).json({
      error: 'Choose a valid pickup location',
      allowed_locations: PICKUP_LOCATIONS
    });
  }

  let sql = `
    SELECT r.*, v.model, v.plate_number
    FROM Ride r
    JOIN Vehicle v ON v.vehicle_id = r.vehicle_id
    WHERE r.ride_status = 'open'
      AND r.departure_time > NOW()
      AND r.available_seats > 0
  `;

  const params = [];

  if (pick_up_location !== undefined) {
    sql += ' AND r.pick_up_location = ?';
    params.push(pick_up_location);
  }

  sql += ' ORDER BY r.departure_time LIMIT 100';

  const [rows] = await pool.execute(sql, params);
  res.json(rows);
};


exports.create = async (req, res) => {
  const { vehicle_id, origin, destination, departure_time, offered_seats, price_per_seat } = req.body;
  const price = Number(price_per_seat);
  if (!positiveInt(vehicle_id) || !text(origin, 150) || !text(destination, 150) || !positiveInt(offered_seats) || !Number.isFinite(price) || price < 0 || !/^\d+(\.\d{1,2})?$/.test(String(price_per_seat)) || !departure_time || Number.isNaN(Date.parse(departure_time)) || Date.parse(departure_time) <= Date.now()) {
    return res.status(400).json({ error: 'Invalid ride details' });
  }
  const [vehicles] = await pool.execute("SELECT v.vehicle_id, v.seat_capacity, d.driver_id FROM Vehicle v JOIN Driver d ON d.driver_id = v.driver_id WHERE v.vehicle_id = ? AND d.student_id = ? AND d.driver_status = 'approved'", [vehicle_id, req.studentId]);
  if (!vehicles.length) return res.status(403).json({ error: 'Vehicle must belong to an approved driver' });
  if (Number(offered_seats) > vehicles[0].seat_capacity) return res.status(400).json({ error: 'Seats exceed vehicle capacity' });
  const [result] = await pool.execute(
    'INSERT INTO Ride (driver_id, vehicle_id, origin, destination, departure_time, offered_seats, available_seats, price_per_seat) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [vehicles[0].driver_id, vehicle_id, origin.trim(), destination.trim(), new Date(departure_time), Number(offered_seats), Number(offered_seats), price]
  );
  res.status(201).json({ ride_id: result.insertId });
};
exports.cancel = async (req, res) => {
  if (!positiveInt(req.params.id)) return res.status(400).json({ error: 'Invalid ride ID' });
  const [result] = await pool.execute("UPDATE Ride r JOIN Driver d ON d.driver_id = r.driver_id SET r.ride_status = 'cancelled' WHERE r.ride_id = ? AND d.student_id = ? AND r.ride_status = 'open' AND NOT EXISTS (SELECT 1 FROM Booking b WHERE b.ride_id = r.ride_id AND b.booking_status = 'confirmed')", [req.params.id, req.studentId]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Open ride not found, or it still has confirmed bookings' });
  res.json({ cancelled: true });
};
