const pool = require('../db');
const { positiveInt } = require('../middleware/validate');

const DEMO_QR_URL = "/TheGoat's_QR.jpeg";
const DEMO_AMOUNT = 40;

// Lock Ride before Booking, matching booking cancellation.
async function lockOwnedBooking(connection, bookingId, studentId) {
  const [lookup] = await connection.execute(
    'SELECT ride_id FROM Booking WHERE booking_id = ?',
    [bookingId]
  );

  if (!lookup.length) return null;

  const [rides] = await connection.execute(
    'SELECT ride_status FROM Ride WHERE ride_id = ? FOR UPDATE',
    [lookup[0].ride_id]
  );

  const [bookings] = await connection.execute(
    `SELECT b.booking_id, b.booking_status
     FROM Booking b
     JOIN Passenger p ON p.passenger_id = b.passenger_id
     WHERE b.booking_id = ? AND p.student_id = ?
     FOR UPDATE`,
    [bookingId, studentId]
  );

  if (!rides.length || !bookings.length) return null;

  return {
    ...bookings[0],
    ride_status: rides[0].ride_status
  };
}

// Create or retrieve the passenger's demo payment.
exports.create = async (req, res) => {
  const bookingId = Number(req.body?.booking_id);

  if (!positiveInt(bookingId)) {
    return res.status(400).json({ error: 'Invalid booking ID' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const booking = await lockOwnedBooking(
      connection, bookingId, req.studentId
    );

    if (!booking) {
      await connection.rollback();
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (
      booking.booking_status !== 'confirmed' ||
      booking.ride_status === 'cancelled'
    ) {
      await connection.rollback();
      return res.status(409).json({
        error: 'Payment requires a confirmed booking on a valid ride'
      });
    }

    const [existing] = await connection.execute(
      'SELECT * FROM Payment WHERE booking_id = ? FOR UPDATE',
      [bookingId]
    );

    let payment = existing[0];
    const created = !payment;

    if (created) {
      const [result] = await connection.execute(
        `INSERT INTO Payment (booking_id, qr_code_url)
         VALUES (?, ?)`,
        [bookingId, DEMO_QR_URL]
      );

      payment = {
        payment_id: result.insertId,
        booking_id: bookingId,
        qr_code_url: DEMO_QR_URL,
        payment_status: 'pending'
      };
    }

    await connection.commit();

    res.status(created ? 201 : 200).json({
      ...payment,
      amount: DEMO_AMOUNT,
      demo: true
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// List only payments belonging to the signed-in passenger.
exports.mine = async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT pay.*
     FROM Payment pay
     JOIN Booking b ON b.booking_id = pay.booking_id
     JOIN Passenger p ON p.passenger_id = b.passenger_id
     WHERE p.student_id = ?
     ORDER BY pay.payment_id DESC`,
    [req.studentId]
  );

  res.json(rows.map(payment => ({
    ...payment,
    amount: DEMO_AMOUNT,
    demo: true
  })));
};

// Demo only: the passenger simulates payment; no money is transferred.
exports.markPaid = async (req, res) => {
  const paymentId = Number(req.params.id);

  if (!positiveInt(paymentId)) {
    return res.status(400).json({ error: 'Invalid payment ID' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [lookup] = await connection.execute(
      'SELECT booking_id FROM Payment WHERE payment_id = ?',
      [paymentId]
    );

    const booking = lookup.length
      ? await lockOwnedBooking(
          connection, lookup[0].booking_id, req.studentId
        )
      : null;

    if (!booking) {
      await connection.rollback();
      return res.status(404).json({ error: 'Payment not found' });
    }

    if (
      booking.booking_status !== 'confirmed' ||
      booking.ride_status === 'cancelled'
    ) {
      await connection.rollback();
      return res.status(409).json({
        error: 'Payment requires a confirmed booking on a valid ride'
      });
    }

    await connection.execute(
      `UPDATE Payment
       SET payment_status = 'paid'
       WHERE payment_id = ?`,
      [paymentId]
    );

    await connection.commit();

    res.json({
      payment_id: paymentId,
      payment_status: 'paid',
      amount: DEMO_AMOUNT,
      demo: true,
      message: 'Demo payment confirmed. No money was transferred.'
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};