const { OAuth2Client } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { studentId } = require('../middleware/validate');
const googleClient = new OAuth2Client();

const authenticate = signup => async (req, res) => {
  const { credential, phone: rawPhone } = req.body || {};
  const phone = typeof rawPhone === 'string' ? rawPhone.trim() : '';
  if (typeof credential !== 'string' || !credential.trim()) {
    return res.status(400).json({ error: 'Google credential is required' });
  }
  if (signup && !/^0[0-9]{9}$/.test(phone)) {
    return res.status(400).json({ error: 'A 10-digit Thai phone number is required for sign up' });
  }
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch (_err) {
    return res.status(401).json({ error: 'Invalid Google ID token' });
  }
  if (!payload || typeof payload.sub !== 'string' || !payload.sub || typeof payload.email !== 'string') {
    return res.status(401).json({ error: 'Google ID token is missing account information' });
  }
  const domain = (process.env.SIIT_ALLOWED_DOMAIN || '').trim().toLowerCase();
  const email = payload.email.toLowerCase();
  const hostedDomain = typeof payload.hd === 'string' ? payload.hd.toLowerCase() : '';
  if (!domain || payload.email_verified !== true || hostedDomain !== domain || !email.endsWith(`@${domain}`)) {
    return res.status(403).json({ error: 'An authorized SIIT Google account is required' });
  }
  // Identity comes only from the Google-verified email, never the request body.
  const student_id = email.split('@')[0];
  if (!studentId(student_id)) return res.status(403).json({ error: 'Your SIIT email must have exactly 10 student ID digits before @.' });
  if (!signup) {
    const [members] = await pool.execute('SELECT student_id, phone FROM Student WHERE google_id = ?', [payload.sub]);
    if (!members.length) return res.status(403).json({ error: 'Please sign up first.' });
    if (String(members[0].student_id) !== student_id) return res.status(409).json({ error: 'Stored student ID does not match your Google email. Contact the administrator to correct your account.' });
    if (!/^0[0-9]{9}$/.test(members[0].phone || '')) return res.status(403).json({ error: 'Please use Sign up to complete your phone number.' });
    const id = String(members[0].student_id);
    return res.json({ token: jwt.sign({ studentId: id }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '2h' }), student_id: id, expires_in: 7200 });
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [byGoogle] = await connection.execute('SELECT student_id, phone FROM Student WHERE google_id = ? FOR UPDATE', [payload.sub]);
    if (byGoogle.length && String(byGoogle[0].student_id) !== student_id) {
      await connection.rollback();
      return res.status(409).json({ error: 'Stored student ID does not match your Google email. Contact the administrator to correct your account.' });
    }
    if (byGoogle.length && /^0[0-9]{9}$/.test(byGoogle[0].phone || '')) {
      await connection.rollback();
      return res.status(409).json({ error: 'Already registered. Please use Login.' });
    }
    const [byEmail] = await connection.execute('SELECT student_id, google_id FROM Student WHERE email = ? FOR UPDATE', [email]);
    if (byEmail.length && (String(byEmail[0].student_id) !== student_id || byEmail[0].google_id !== payload.sub)) {
      await connection.rollback();
      return res.status(409).json({ error: 'Email is linked to another account' });
    }
    const [byId] = await connection.execute('SELECT google_id FROM Student WHERE student_id = ? FOR UPDATE', [student_id]);
    if (byId.length && byId[0].google_id !== payload.sub) {
      await connection.rollback();
      return res.status(409).json({ error: 'Student ID is linked to another Google account' });
    }
    await connection.execute(
      `INSERT INTO Student (student_id, google_id, email, first_name, last_name, picture_url, phone)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE email=VALUES(email), first_name=VALUES(first_name),
       last_name=VALUES(last_name), picture_url=VALUES(picture_url), phone=VALUES(phone)`,
      [student_id, payload.sub, email, payload.given_name || '', payload.family_name || '', payload.picture || null, phone]
    );
    await connection.execute('INSERT IGNORE INTO Passenger (student_id) VALUES (?)', [student_id]);
    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
  res.status(201).json({ registered: true, message: 'Registration complete. Please log in with Google.' });
};

exports.google = authenticate(false);
exports.signup = authenticate(true);
