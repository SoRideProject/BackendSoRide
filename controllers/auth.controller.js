const { OAuth2Client } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { studentId } = require('../middleware/validate');
const googleClient = new OAuth2Client();

const authenticate = signup => async (req, res) => {
  const { credential } = req.body || {};
  if (typeof credential !== 'string' || !credential.trim()) {
    return res.status(400).json({ error: 'Google credential is required' });
  }
  let payload; //Get Student data from Google acc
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
  // Identity comes only from the Google-verified email, never the request body.
  const student_id = email.split('@')[0];
  if (!studentId(student_id)) return res.status(403).json({ error: 'Your SIIT email must have exactly 10 student ID digits before @.' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [byGoogle] = await connection.execute('SELECT student_id FROM Student WHERE google_id = ? FOR UPDATE', [payload.sub]);

    if (byGoogle.length) {
      await connection.rollback();
      if (String(byGoogle[0].student_id) !== student_id) return res.status(409).json({ error: 'Stored student ID does not match your Google email. Contact the administrator to correct your account.' });
      if (signup) return res.status(409).json({ error: 'Already registered. Please use Login.' });
      return res.json({ token: jwt.sign({ studentId: student_id }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '2h' }), student_id, expires_in: 7200 });
    }
    const [byEmail] = await connection.execute('SELECT student_id, google_id FROM Student WHERE email = ? FOR UPDATE', [email]);
    if (byEmail.length && (String(byEmail[0].student_id) !== student_id || byEmail[0].google_id !== payload.sub)) {
      await connection.rollback();
      return res.status(409).json({ error: 'Email is linked to another account' });
    }
    const [byStudent] = await connection.execute('SELECT student_id FROM Student WHERE student_id = ? FOR UPDATE', [student_id]);
    if (byStudent.length) {
      await connection.rollback();
      return res.status(409).json({ error: 'Student ID is linked to another account' });
    }
    await connection.execute(
      `INSERT INTO Student (student_id, google_id, email, first_name, last_name, picture_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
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
  if (!signup) return res.json({ token: jwt.sign({ studentId: student_id }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '2h' }), student_id, expires_in: 7200 });
  res.status(201).json({ registered: true, message: 'Registration complete. Please log in with Google.' });
};

//Separate login and signup
exports.google = authenticate(false);
exports.signup = authenticate(true);
