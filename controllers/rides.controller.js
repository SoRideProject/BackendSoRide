const pool = require('../db');
const { positiveInt, text } = require('../middleware/validate');

// Allowed pickup locations.
const PICKUP_LOCATIONS = [
  '2B casa',
  'Kave',
  'Dcondo',
  'Modiz',
  'Rangsit Campus',
];

// Allowed destination locations
const DESTINATIONS = [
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
    SELECT r.*, v.model, v.color, v.plate_number, CONCAT_WS(' ', s.first_name, s.last_name) AS driver_name
    FROM Ride r
    JOIN Vehicle v ON v.vehicle_id = r.vehicle_id
    JOIN Driver owner ON owner.driver_id = r.driver_id
    JOIN Student s ON s.student_id = owner.student_id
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

// Return rides owned by the signed-in driver.
// Count confirmed bookings because they prevent ride cancellation.
exports.mine = async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT r.*, v.model, v.color, v.plate_number,
      (
        SELECT COUNT(*)
        FROM Booking b
        WHERE b.ride_id = r.ride_id
          AND b.booking_status = 'confirmed'
      ) AS active_bookings
     FROM Ride r
     JOIN Driver d ON d.driver_id = r.driver_id
     JOIN Vehicle v ON v.vehicle_id = r.vehicle_id
    JOIN Driver owner ON owner.driver_id = r.driver_id
    JOIN Student s ON s.student_id = owner.student_id
     WHERE d.student_id = ?
     ORDER BY r.departure_time DESC`,
    [req.studentId]
  );

  res.json(rows);
};

// Create a ride using an approved driver's own vehicle.
exports.create = async (req, res) => {
  const {
    vehicle_id,
    pick_up_location,
    destination,
    departure_time,
    offered_seats
  } = req.body;

  // Both locations must be allowed, and they must be different.
  if (
    !PICKUP_LOCATIONS.includes(pick_up_location) ||
    !DESTINATIONS.includes(destination) ||
    pick_up_location === destination
  ) {
    return res.status(400).json({
      error: 'Choose a valid pickup and a different destination'
    });
  }

  // Accept the UTC timestamp sent by the frontend's toISOString().
  const validDepartureFormat =
    typeof departure_time === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(departure_time);

  const departureTimestamp = validDepartureFormat
    ? Date.parse(departure_time)
    : NaN;

  // Reject invalid dates or dates JavaScript silently adjusts.
  const validDepartureDate =
    Number.isFinite(departureTimestamp) &&
    new Date(departureTimestamp).toISOString() === departure_time;

  // Reject invalid IDs, seats, or departure times.
  if (
    !positiveInt(vehicle_id) ||
    !positiveInt(offered_seats) ||
    Number(offered_seats) > 6 ||
    !validDepartureDate ||
    departureTimestamp <= Date.now()
  ) {
    return res.status(400).json({
      error: 'Provide a valid vehicle, 1–6 seats, and a future departure'
    });
  }

  // Convert the UTC instant to Thailand wall time for MySQL DATETIME.
  const departureForDatabase = new Date(
    departureTimestamp + 7 * 60 * 60 * 1000
  )
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');

  // Find the selected vehicle only if it belongs to
  // the signed-in student and their driver profile is approved.
  const [vehicles] = await pool.execute(
    `SELECT v.vehicle_id, v.seat_capacity, d.driver_id
     FROM Vehicle v
     JOIN Driver d ON d.driver_id = v.driver_id
     WHERE v.vehicle_id = ?
       AND d.student_id = ?
       AND d.driver_status = 'approved'`,
    [Number(vehicle_id), req.studentId]
  );

  if (!vehicles.length) {
    return res.status(403).json({
      error: 'Vehicle must belong to an approved driver'
    });
  }

  // The driver cannot offer more seats than their vehicle holds.
  if (Number(offered_seats) > vehicles[0].seat_capacity) {
    return res.status(400).json({
      error: 'Seats exceed vehicle capacity'
    });
  }

  // All offered seats are available when the ride is first created.
  const [result] = await pool.execute(
    `INSERT INTO Ride (
      driver_id,
      vehicle_id,
      pick_up_location,
      destination,
      departure_time,
      offered_seats,
      available_seats
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      vehicles[0].driver_id,
      Number(vehicle_id),
      pick_up_location,
      destination,
      departureForDatabase,
      Number(offered_seats),
      Number(offered_seats)
    ]
  );

  return res.status(201).json({
    ride_id: result.insertId,
    message: 'Ride created successfully'
  });
};





// Cancel the signed-in driver's open ride.
// Block cancellation if confirmed passengers exist.
// Cancel pending requests together with the ride.
exports.cancel = async (req, res) => {
  const rideId = Number(req.params.id);

  if (!positiveInt(rideId)) {
    return res.status(400).json({
      error: 'Invalid ride ID'
    });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Lock the ride while checking and changing its state.
    const [rides] = await connection.execute(
      `SELECT driver_id, ride_status
       FROM Ride
       WHERE ride_id = ?
       FOR UPDATE`,
      [rideId]
    );

    if (!rides.length) {
      await connection.rollback();
      return res.status(404).json({
        error: 'Ride not found'
      });
    }

    // Check that the ride belongs to the signed-in student.
    const [drivers] = await connection.execute(
      `SELECT driver_id
       FROM Driver
       WHERE driver_id = ? AND student_id = ?`,
      [rides[0].driver_id, req.studentId]
    );

    if (!drivers.length) {
      await connection.rollback();
      return res.status(404).json({
        error: 'Ride not found'
      });
    }

    if (rides[0].ride_status !== 'open') {
      await connection.rollback();
      return res.status(409).json({
        error: 'Only open rides can be cancelled'
      });
    }

    // Confirmed passengers must be handled before cancelling.
    const [bookings] = await connection.execute(
      `SELECT booking_id
       FROM Booking
       WHERE ride_id = ? AND booking_status = 'confirmed'
       FOR UPDATE`,
      [rideId]
    );

    if (bookings.length) {
      await connection.rollback();
      return res.status(409).json({
        error: 'Cannot cancel a ride with confirmed passengers'
      });
    }

    await connection.execute(
      `UPDATE Ride
       SET ride_status = 'cancelled'
       WHERE ride_id = ?`,
      [rideId]
    );

    await connection.execute(
      `UPDATE Booking
       SET booking_status = 'cancelled'
       WHERE ride_id = ? AND booking_status = 'pending'`,
      [rideId]
    );

    await connection.commit();

    return res.json({
      cancelled: true,
      message: 'Ride and pending requests cancelled'
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Let the ride owner mark a journey completed after departure.
// Expire pending requests; preserve confirmed bookings and payments.
exports.complete = async (req, res) => {
  const rideId = Number(req.params.id);

  if (!positiveInt(rideId)) {
    return res.status(400).json({ error: 'Invalid ride ID' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Lock Ride first, matching booking approval and cancellation.
    const [rides] = await connection.execute(
      `SELECT driver_id, ride_status,
              departure_time <= NOW() AS has_departed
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

    const [owners] = await connection.execute(
      `SELECT driver_id
       FROM Driver
       WHERE driver_id = ? AND student_id = ?`,
      [ride.driver_id, req.studentId]
    );

    if (!owners.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Ride not found' });
    }

    // Repeated clicks return success without changing anything again.
    if (ride.ride_status === 'completed') {
      await connection.commit();
      return res.json({
        ride_id: rideId,
        ride_status: 'completed',
        message: 'Journey already completed'
      });
    }

    if (ride.ride_status !== 'open') {
      await connection.rollback();
      return res.status(409).json({
        error: 'Only open rides can be completed'
      });
    }

    if (!Number(ride.has_departed)) {
      await connection.rollback();
      return res.status(409).json({
        error: 'You can complete the journey after departure time'
      });
    }

    await connection.execute(
      `UPDATE Ride
       SET ride_status = 'completed'
       WHERE ride_id = ?`,
      [rideId]
    );

    await connection.execute(
      `UPDATE Booking
       SET booking_status = 'expired'
       WHERE ride_id = ? AND booking_status = 'pending'`,
      [rideId]
    );

    await connection.commit();

    res.json({
      ride_id: rideId,
      ride_status: 'completed',
      message: 'Journey completed'
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};