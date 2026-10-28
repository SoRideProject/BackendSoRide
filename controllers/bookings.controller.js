const pool = require('../db');
const { positiveInt } = require('../middleware/validate');
exports.create = async (req, res) => {
  const rideId = Number(req.params.id);
  const seats = Number(req.body.number_of_seats);
  if (!positiveInt(rideId) || !positiveInt(seats) || seats > 20) return res.status(400).json({ error: 'Invalid ride or seat count' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    // Lock the ride before reading seats. Concurrent requests serialize here.
    const [rides] = await connection.execute('SELECT ride_id, driver_id, available_seats, ride_status, departure_time FROM Ride WHERE ride_id = ? FOR UPDATE', [rideId]);
    if (!rides.length) { await connection.rollback(); return res.status(404).json({ error: 'Ride not found' }); }
    const ride = rides[0];
    if (ride.ride_status !== 'open' || new Date(ride.departure_time) <= new Date()) { await connection.rollback(); return res.status(409).json({ error: 'Ride is not open' }); }
    if (ride.available_seats < seats) { await connection.rollback(); return res.status(409).json({ error: 'Not enough seats' }); }
    const [drivers] = await connection.execute('SELECT student_id FROM Driver WHERE driver_id = ?', [ride.driver_id]);
    if (drivers[0]?.student_id === req.studentId) { await connection.rollback(); return res.status(400).json({ error: 'Driver cannot book own ride' }); }
    const [passengers] = await connection.execute("SELECT passenger_id FROM Passenger WHERE student_id = ? AND passenger_status = 'active'", [req.studentId]);
    if (!passengers.length) { await connection.rollback(); return res.status(403).json({ error: 'Active passenger profile required' }); }
    const [existing] = await connection.execute("SELECT booking_id FROM Booking WHERE ride_id = ? AND passenger_id = ? AND booking_status = 'confirmed'", [rideId, passengers[0].passenger_id]);
    if (existing.length) { await connection.rollback(); return res.status(409).json({ error: 'Already booked this ride' }); }
    const [result] = await connection.execute("INSERT INTO Booking (passenger_id, ride_id, number_of_seats, booking_status) VALUES (?, ?, ?, 'confirmed')", [passengers[0].passenger_id, rideId, seats]);
    await connection.execute('UPDATE Ride SET available_seats = available_seats - ? WHERE ride_id = ?', [seats, rideId]);
    await connection.commit();
    res.status(201).json({ booking_id: result.insertId });
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally { connection.release(); }
};
exports.mine = async (req, res) => {
  const [rows] = await pool.execute('SELECT b.*, r.pick_up_location, r.destination, r.departure_time FROM Booking b JOIN Passenger p ON p.passenger_id = b.passenger_id JOIN Ride r ON r.ride_id = b.ride_id WHERE p.student_id = ? ORDER BY b.booking_time DESC', [req.studentId]);
  res.json(rows);
};
exports.cancel = async (req, res) => {
  const bookingId = Number(req.params.id);
  if (!positiveInt(bookingId)) return res.status(400).json({ error: 'Invalid booking ID' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    // Read the ride ID, then lock Ride first: same lock order as booking creation.
    const [lookup] = await connection.execute('SELECT ride_id FROM Booking WHERE booking_id = ?', [bookingId]);
    if (!lookup.length) { await connection.rollback(); return res.status(404).json({ error: 'Booking not found' }); }
    await connection.execute('SELECT ride_id FROM Ride WHERE ride_id = ? FOR UPDATE', [lookup[0].ride_id]);
    const [rows] = await connection.execute('SELECT b.ride_id, b.number_of_seats, b.booking_status FROM Booking b JOIN Passenger p ON p.passenger_id = b.passenger_id WHERE b.booking_id = ? AND p.student_id = ? FOR UPDATE', [bookingId, req.studentId]);
    if (!rows.length || rows[0].booking_status !== 'confirmed') { await connection.rollback(); return res.status(404).json({ error: 'Confirmed booking not found' }); }
    const [paid] = await connection.execute("SELECT payment_id FROM Payment WHERE booking_id = ? AND payment_status = 'paid'", [bookingId]);
    if (paid.length) { await connection.rollback(); return res.status(409).json({ error: 'Paid booking needs manual refund handling' }); }
    await connection.execute("UPDATE Booking SET booking_status = 'cancelled' WHERE booking_id = ?", [bookingId]);
    await connection.execute('UPDATE Ride SET available_seats = available_seats + ? WHERE ride_id = ?', [rows[0].number_of_seats, rows[0].ride_id]);
    await connection.commit();
    res.json({ cancelled: true });
  } catch (err) { await connection.rollback(); throw err; }
  finally { connection.release(); }
};
