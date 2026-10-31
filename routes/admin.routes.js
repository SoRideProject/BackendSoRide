const router = require('express').Router();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const wrap = require('../middleware/asyncHandler');
const { positiveInt } = require('../middleware/validate');
const attempts = new Map();
router.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const { ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_PASSWORD_HASH, ADMIN_PASSWORD_SALT, JWT_SECRET } = process.env;
  const useHash = Boolean(ADMIN_PASSWORD_HASH || ADMIN_PASSWORD_SALT);
  const passwordConfigured = useHash
    ? Boolean(ADMIN_PASSWORD_SALT && /^[a-f0-9]{128}$/i.test(ADMIN_PASSWORD_HASH || ''))
    : Boolean(ADMIN_PASSWORD);
  if (!ADMIN_USERNAME || !passwordConfigured || !JWT_SECRET) return res.status(503).json({ error: 'Admin access is not configured.' });
  const now = Date.now();
  for (const [key, entry] of attempts) if (entry.until < now) attempts.delete(key);
  const entry = attempts.get(req.ip) || { count: 0, until: now + 15 * 60 * 1000 };
  if (entry.count >= 5) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
  if (typeof username !== 'string' || typeof password !== 'string' || password.length > 256 || username.length > 100) return res.status(400).json({ error: 'Enter username and password.' });
  const actual = useHash
    ? crypto.scryptSync(password, ADMIN_PASSWORD_SALT, 64)
    : crypto.createHash('sha256').update(password).digest();
  const expected = useHash
    ? Buffer.from(ADMIN_PASSWORD_HASH, 'hex')
    : crypto.createHash('sha256').update(ADMIN_PASSWORD).digest();
  if (expected.length !== actual.length || !crypto.timingSafeEqual(actual, expected) || username !== ADMIN_USERNAME) {
    entry.count++; attempts.set(req.ip, entry);
    return res.status(401).json({ error: 'Incorrect username or password.' });
  }
  attempts.delete(req.ip);
  res.json({ token: jwt.sign({ role: 'admin' }, JWT_SECRET, { algorithm: 'HS256', subject: ADMIN_USERNAME, audience: 'soride-admin', expiresIn: '1h' }) });
});
router.use((req, res, next) => {
  try {
    const header = req.get('authorization') || '';
    const payload = jwt.verify(header.startsWith('Bearer ') ? header.slice(7) : '', process.env.JWT_SECRET, { algorithms: ['HS256'], audience: 'soride-admin' });
    if (payload.role !== 'admin' || payload.sub !== process.env.ADMIN_USERNAME) throw new Error('Forbidden');
    next();
  } catch (_) { res.status(401).json({ error: 'Admin sign in required.' }); }
});
router.get('/drivers', wrap(async (req, res) => {
  const status = req.query.status || 'pending';
  const q = req.query.q || '';
  if (typeof q !== 'string' || q.length > 100) return res.status(400).json({ error: 'Search must be at most 100 characters.' });
  if (!['pending', 'approved', 'suspended', 'all'].includes(status)) return res.status(400).json({ error: 'Invalid status.' });
  const conditions = [];
  const params = [];
  if (status !== 'all') { conditions.push('d.driver_status = ?'); params.push(status); }
  if (q.trim()) {
    conditions.push("LOCATE(LOWER(?), LOWER(CONCAT_WS(' ', s.first_name, s.last_name, s.student_id, s.email))) > 0");
    params.push(q.trim());
  }
  const [rows] = await pool.execute(`SELECT d.driver_id, d.student_id, d.license_no, d.driver_status,
    s.first_name, s.last_name, s.email FROM Driver d JOIN Student s ON s.student_id = d.student_id
    ${conditions.length ? 'WHERE ' + conditions.join(' AND ') : ''} ORDER BY d.driver_id DESC`, params);
  res.json(rows);
}));
router.get('/students', wrap(async (req, res) => {
  const q = req.query.q || '';
  if (typeof q !== 'string' || q.length > 100) return res.status(400).json({ error: 'Search must be at most 100 characters.' });
  const [rows] = await pool.execute(`SELECT student_id, first_name, last_name, email, phone FROM Student
    ${q.trim() ? "WHERE LOCATE(LOWER(?), LOWER(CONCAT_WS(' ', first_name, last_name, student_id, email))) > 0" : ''}
    ORDER BY first_name, last_name, student_id`, q.trim() ? [q.trim()] : []);
  res.json(rows);
}));
router.patch('/drivers/:id/status', wrap(async (req, res) => {
  const { status, previous_status, license_no } = req.body || {};
  if (!positiveInt(req.params.id) || !['approved', 'suspended', 'pending'].includes(status) || !['approved', 'suspended', 'pending'].includes(previous_status) || typeof license_no !== 'string') return res.status(400).json({ error: 'Invalid driver status.' });
  const [result] = await pool.execute('UPDATE Driver SET driver_status = ? WHERE driver_id = ? AND driver_status = ? AND license_no = ?', [status, req.params.id, previous_status, license_no]);
  if (!result.affectedRows) return res.status(409).json({ error: 'Driver details changed or no longer exist. Refresh and review again.' });
  res.json({ updated: true });
}));
router.get('/trips', wrap(async (_req,res)=>{
 const [rows]=await pool.execute('SELECT r.*, v.model, v.plate_number FROM Ride r JOIN Vehicle v ON v.vehicle_id=r.vehicle_id ORDER BY r.departure_time DESC LIMIT 200');res.json(rows);
}));
router.get('/summary', wrap(async (_req,res)=>{
 const [rows]=await pool.execute("SELECT (SELECT COUNT(*) FROM Student) AS students, (SELECT COUNT(*) FROM Ride WHERE ride_status='open' AND departure_time>NOW()) AS active_rides, (SELECT COUNT(*) FROM Booking) AS bookings, (SELECT COUNT(*) FROM Booking WHERE booking_status='confirmed') AS confirmed");res.json(rows[0]);
}));
module.exports = router;
