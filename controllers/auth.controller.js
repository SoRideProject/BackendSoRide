const { OAuth2Client } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { studentId } = require('../middleware/validate');
const googleClient = new OAuth2Client();

exports.google = async (req, res) => {
  const { credential, student_id } = req.body;
  if (typeof credential !== 'string' || !studentId(student_id)) {
    return res.status(400).json({ error: 'credential and 10-digit student_id are required' });
  }
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch (_err) {
    return res.status(401).json({ error: 'Invalid Google ID token' });
  }
  const domain = (process.env.SIIT_ALLOWED_DOMAIN || '').toLowerCase();
  const email = (payload.email || '').toLowerCase();
  if (!domain || !payload.email_verified || payload.hd?.toLowerCase() !== domain || !email.endsWith(`@${domain}`)) {
    return res.status(403).json({ error: 'An authorized SIIT Google account is required' });
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [byGoogle] = await connection.execute('SELECT student_id, status FROM Student WHERE google_id = ? FOR UPDATE', [payload.sub]);
    const [byEmail] = await connection.execute('SELECT student_id, google_id FROM Student WHERE email = ? FOR UPDATE', [email]);
    if (byEmail.length && (byEmail[0].student_id !== student_id || byEmail[0].google_id !== payload.sub)) {
      await connection.rollback();
      return res.status(409).json({ error: 'Email is linked to another account' });
    }
    if (byGoogle.length && byGoogle[0].student_id !== student_id) {
      await connection.rollback();
      return res.status(409).json({ error: 'This Google account is linked to another student ID' });
    }
    const [byId] = await connection.execute('SELECT google_id, status FROM Student WHERE student_id = ? FOR UPDATE', [student_id]);
    if (byId.length && byId[0].google_id !== payload.sub) {
      await connection.rollback();
      return res.status(409).json({ error: 'Student ID is linked to another Google account' });
    }
    if ((byGoogle[0] || byId[0])?.status !== undefined && (byGoogle[0] || byId[0]).status !== 'active') {
      await connection.rollback();
      return res.status(403).json({ error: 'Student account is inactive' });
    }
    await connection.execute(
      `INSERT INTO Student (student_id, google_id, email, first_name, last_name, picture_url)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE email=VALUES(email), first_name=VALUES(first_name),
       last_name=VALUES(last_name), picture_url=VALUES(picture_url)`,
      [student_id, payload.sub, email, payload.given_name || '', payload.family_name || '', payload.picture || null]
    );
    await connection.execute('INSERT IGNORE INTO Passenger (student_id) VALUES (?)', [student_id]);
    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
  const token = jwt.sign({ studentId: student_id }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '2h' });
  res.json({ token, student_id, expires_in: 7200 });
};
