const jwt = require('jsonwebtoken');
module.exports = (req, res, next) => {
 const header = req.get('authorization') || '';
 if (!header.startsWith('Bearer ')) return res.status(401).json({error:'Sign in required'});
 try {
  const payload = jwt.verify(header.slice(7),process.env.JWT_SECRET,{algorithms:['HS256']});
  if (!/^\d{10}$/.test(String(payload.studentId || ''))) throw new Error('Invalid student');
  req.studentId = String(payload.studentId); next();
 } catch (_) { res.status(401).json({error:'Sign in required'}); }
};
