const pool = require('../db');
const { positiveInt } = require('../middleware/validate');
exports.create = async (req, res) => {
  const bookingId = Number(req.body.booking_id);
  if (!positiveInt(bookingId)) return res.status(400).json({ error: 'Invalid booking ID' });
  const [rows] = await pool.execute("SELECT b.number_of_seats, r.price_per_seat, d.payment_qr_url FROM Booking b JOIN Passenger p ON p.passenger_id = b.passenger_id JOIN Ride r ON r.ride_id = b.ride_id JOIN Driver d ON d.driver_id = r.driver_id WHERE b.booking_id = ? AND p.student_id = ? AND b.booking_status = 'confirmed'", [bookingId, req.studentId]);
  if (!rows.length) return res.status(404).json({ error: 'Confirmed booking not found' });
  const amount = Number(rows[0].number_of_seats) * Number(rows[0].price_per_seat);
  const [result] = await pool.execute("INSERT INTO Payment (booking_id, amount) VALUES (?, ?)", [bookingId, amount]);
  res.status(201).json({ payment_id: result.insertId, amount, payment_status: 'pending', payment_qr_url: rows[0].payment_qr_url });
};
exports.mine = async (req, res) => {
  const [rows] = await pool.execute('SELECT pay.*, d.payment_qr_url FROM Payment pay JOIN Booking b ON b.booking_id = pay.booking_id JOIN Passenger p ON p.passenger_id = b.passenger_id JOIN Ride r ON r.ride_id = b.ride_id JOIN Driver d ON d.driver_id = r.driver_id WHERE p.student_id = ? ORDER BY pay.payment_id DESC', [req.studentId]);
  res.json(rows);
};
// Demo only: a real paid status requires a trusted payment provider callback or admin verification.
exports.markPaid = async (req, res) => {
  const id = Number(req.params.id);
  if (!positiveInt(id)) return res.status(400).json({ error: 'Invalid payment ID' });
  const [result] = await pool.execute("UPDATE Payment pay JOIN Booking b ON b.booking_id = pay.booking_id JOIN Ride r ON r.ride_id = b.ride_id JOIN Driver d ON d.driver_id = r.driver_id SET pay.payment_status = 'paid', pay.payment_time = NOW() WHERE pay.payment_id = ? AND d.student_id = ? AND pay.payment_status = 'pending' AND b.booking_status = 'confirmed'", [id, req.studentId]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Pending payment not found for this driver' });
  res.json({ payment_status: 'paid' });
};
