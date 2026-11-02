const pool = require('../db');
const { positiveInt } = require('../middleware/validate');


// Request one seat for the signed-in passenger.
// The driver must approve before a seat is deducted.
exports.create = async (req, res) => {
  const rideId = Number(req.params.id);

  if (!positiveInt(rideId)) {
    return res.status(400).json({ error: 'Invalid ride ID' });
  }


  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Lock Ride first, matching approval and cancellation lock order.
    // Use MySQL's clock, just like the public ride search.
    const [rides] = await connection.execute(
      `SELECT ride_id, driver_id, available_seats, ride_status,
              departure_time > NOW() AS is_future
       FROM Ride
       WHERE ride_id = ?
       FOR UPDATE`,
      [rideId]
    );

    if (!rides.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Ride not found' });
    }

    const ride = rides[0];

    if (ride.ride_status !== 'open' || !Number(ride.is_future)) {
      await connection.rollback();
      return res.status(409).json({
        error: 'Ride is closed or has already departed'
      });
    }

    if (Number(ride.available_seats) < 1) {
      await connection.rollback();
      return res.status(409).json({ error: 'Ride is full' });
    }

    const [drivers] = await connection.execute(
      'SELECT student_id FROM Driver WHERE driver_id = ?',
      [ride.driver_id]
    );

    if (
      drivers.length &&
      String(drivers[0].student_id) === String(req.studentId)
    ) {
      await connection.rollback();
      return res.status(400).json({
        error: 'You cannot book your own ride'
      });
    }

    // Older accounts may predate automatic Passenger creation at signup.
    // Repair only missing profiles; never reactivate a restricted passenger.
    // The unique student_id makes this safe for simultaneous booking requests.
    await connection.execute(
      `INSERT INTO Passenger (student_id, passenger_status)
       SELECT student_id, 'active' FROM Student WHERE student_id = ?
       ON DUPLICATE KEY UPDATE passenger_id = Passenger.passenger_id`,
      [req.studentId]
    );

    const [passengers] = await connection.execute(
      `SELECT passenger_id, passenger_status
       FROM Passenger
       WHERE student_id = ?
       FOR UPDATE`,
      [req.studentId]
    );

    if (!passengers.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Student account not found' });
    }

    if (passengers[0].passenger_status !== 'active') {
      await connection.rollback();
      return res.status(403).json({
        error: 'Your passenger account is restricted. Contact the administrator.'
      });
    }

    const passengerId = passengers[0].passenger_id;

    // The schema allows only one booking per passenger per ride,
    // including previous rejected or cancelled requests.
    const [existing] = await connection.execute(
      `SELECT booking_id
       FROM Booking
       WHERE ride_id = ? AND passenger_id = ?`,
      [rideId, passengerId]
    );

    if (existing.length) {
      await connection.rollback();
      return res.status(409).json({
        error: 'You have already requested this ride'
      });
    }

    const [result] = await connection.execute(
      `INSERT INTO Booking (passenger_id, ride_id, booking_status)
       VALUES (?, ?, 'pending')`,
      [passengerId, rideId]
    );

    // Pending requests do not reserve or subtract seats.
    await connection.commit();

    return res.status(201).json({
      booking_id: result.insertId,
      booking_status: 'pending',
      message: 'Request sent. Waiting for driver approval.'
    });
  } catch (err) {
    await connection.rollback();

    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        error: 'You have already requested this ride'
      });
    }

    throw err;
  } finally {
    connection.release();
  }
};

// Let the ride owner approve or reject a pending booking.
// Approval deducts exactly one seat within the same transaction.
exports.setStatus = async (req, res) => {
  const bookingId = Number(req.params.id);
  const { status } = req.body || {};

  if (
    !positiveInt(bookingId) ||
    !['confirmed', 'rejected'].includes(status)
  ) {
    return res.status(400).json({
      error: 'Provide a valid booking ID and status'
    });
  }

  try {
    await pool.execute(
      'CALL sp_set_booking_status(?, ?, ?)',
      [bookingId, req.studentId, status]
    );

    return res.json({
      booking_id: bookingId,
      booking_status: status
    });
  } catch (err) {
    const messages = {
      INVALID_INPUT: [400, 'Invalid booking details'],
      BOOKING_NOT_FOUND: [404, 'Booking not found'],
      DRIVER_NOT_APPROVED: [403, 'Approved driver profile required'],
      BOOKING_NOT_PENDING: [409, 'Only pending requests can be processed'],
      RIDE_UNAVAILABLE: [409, 'Ride is full, closed, or has departed'],
      PASSENGER_INACTIVE: [409, 'Passenger is no longer active'],
      SEAT_COUNT_INCONSISTENT: [409, 'Seat count is inconsistent']
    };

    const mapped =
      err.sqlState === '45000' ? messages[err.sqlMessage] : null;

    if (mapped) {
      return res.status(mapped[0]).json({ error: mapped[1] });
    }

    throw err;
  }
};

// Show booking requests only to the driver who owns this ride.
exports.forRide = async (req, res) => {
  const rideId = Number(req.params.id);

  if (!positiveInt(rideId)) {
    return res.status(400).json({ error: 'Invalid ride ID' });
  }

  const [rides] = await pool.execute(
    `SELECT r.ride_id
     FROM Ride r
     JOIN Driver d ON d.driver_id = r.driver_id
     WHERE r.ride_id = ? AND d.student_id = ?`,
    [rideId, req.studentId]
  );

  if (!rides.length) {
    return res.status(404).json({ error: 'Ride not found' });
  }

  const [rows] = await pool.execute(
    `SELECT b.booking_id, b.booking_status, b.booking_time,
            s.first_name, s.last_name
     FROM Booking b
     JOIN Passenger p ON p.passenger_id = b.passenger_id
     JOIN Student s ON s.student_id = p.student_id
     WHERE b.ride_id = ?
     ORDER BY b.booking_time, b.booking_id`,
    [rideId]
  );

  res.json(rows);
};

// Return the passenger's bookings, including any demo payment.
exports.mine = async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT b.*, r.pick_up_location, r.destination, r.departure_time,
            pay.payment_id, pay.payment_status, v.model, v.color, v.plate_number,
              CONCAT_WS(' ', s.first_name, s.last_name) AS driver_name
     FROM Booking b
     JOIN Passenger p ON p.passenger_id = b.passenger_id
     JOIN Ride r ON r.ride_id = b.ride_id
     LEFT JOIN Payment pay ON pay.booking_id = b.booking_id
       JOIN Vehicle v ON v.vehicle_id = r.vehicle_id
       JOIN Driver d ON d.driver_id = r.driver_id
       JOIN Student s ON s.student_id = d.student_id
     WHERE p.student_id = ?
     ORDER BY b.booking_time DESC`,
    [req.studentId]
  );

  res.json(rows);
};

// Cancel the signed-in passenger's booking before departure.
// Restore one seat only if the booking was confirmed.
exports.cancel = async (req, res) => {
  const bookingId = Number(req.params.id);

  if (!positiveInt(bookingId)) {
    return res.status(400).json({ error: 'Invalid booking ID' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [lookup] = await connection.execute(
      'SELECT ride_id FROM Booking WHERE booking_id = ?',
      [bookingId]
    );

    if (!lookup.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Booking not found' });
    }

    const rideId = lookup[0].ride_id;

    // Always lock Ride before Booking, matching driver approval.
    const [rides] = await connection.execute(
      `SELECT ride_status, available_seats, offered_seats,
              departure_time > NOW() AS is_future
       FROM Ride
       WHERE ride_id = ?
       FOR UPDATE`,
      [rideId]
    );

    if (!rides.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Ride not found' });
    }

    const [bookings] = await connection.execute(
      `SELECT b.booking_status
       FROM Booking b
       JOIN Passenger p ON p.passenger_id = b.passenger_id
       WHERE b.booking_id = ? AND p.student_id = ?
       FOR UPDATE`,
      [bookingId, req.studentId]
    );

    if (!bookings.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Booking not found' });
    }

    const previousStatus = bookings[0].booking_status;

    if (!['pending', 'confirmed'].includes(previousStatus)) {
      await connection.rollback();
      return res.status(409).json({
        error: 'Only pending or confirmed bookings can be cancelled'
      });
    }

    const ride = rides[0];

    if (ride.ride_status !== 'open' || !Number(ride.is_future)) {
      await connection.rollback();
      return res.status(409).json({
        error: 'Ride is closed or has already departed'
      });
    }

    // Keep the existing rule for paid bookings until we
    // confirm the team's updated payment flow.
    const [paid] = await connection.execute(
      `SELECT payment_id
       FROM Payment
       WHERE booking_id = ? AND payment_status = 'paid'
       FOR UPDATE`,
      [bookingId]
    );

    if (paid.length) {
      await connection.rollback();
      return res.status(409).json({
        error: 'Paid booking needs manual refund handling'
      });
    }

    await connection.execute(
      `UPDATE Booking
       SET booking_status = 'cancelled'
       WHERE booking_id = ?`,
      [bookingId]
    );

    await connection.commit();

    res.json({
      cancelled: true,
      booking_status: 'cancelled'
    });
  }  catch (err) {
  await connection.rollback();

  if (
    err.sqlState === '45000' &&
    err.sqlMessage === 'SEAT_COUNT_INCONSISTENT'
  ) {
    return res.status(409).json({
      error: 'Seat count is inconsistent. Please contact the administrator.'
    });
  }

  throw err;
} finally {
  connection.release();
}};
