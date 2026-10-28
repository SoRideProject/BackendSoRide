const jwt = require('jsonwebtoken');
function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token || !process.env.JWT_SECRET) return res.status(401).json({ error: 'Sign in required' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!payload.studentId || payload.role === 'admin') return res.status(401).json({ error: 'Student sign in required' });
    req.studentId = payload.studentId;
    next();
  } catch (_err) {
    res.status(401).json({ error: 'Invalid or expired session' });
  }
}
module.exports = requireAuth;
