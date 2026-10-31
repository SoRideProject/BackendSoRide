require('dotenv').config();
const express = require('express');
const path = require('path');
const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));
app.use('/js', express.static(path.join(__dirname, 'js')));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/admin', require('./routes/admin.routes'));
app.get('/health', (_req, res) => res.json({ ok: true }));
app.get('/config', (_req, res) => res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID || '' }));
app.use('/auth', require('./routes/auth.routes'));
app.use('/students', require('./routes/students.routes'));
app.use('/drivers', require('./routes/drivers.routes'));
app.use('/vehicles', require('./routes/vehicles.routes'));
app.use('/rides', require('./routes/rides.routes'));
app.use('/bookings', require('./routes/bookings.routes'));
app.use('/payments', require('./routes/payments.routes'));
app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Record already exists' });
  if (err.code === 'ER_NO_REFERENCED_ROW_2') return res.status(400).json({ error: 'Related record not found' });
  res.status(500).json({ error: 'Internal server error' });
});

const port = Number(process.env.PORT || 3000);
if (require.main === module) {
  if (!process.env.JWT_SECRET || !process.env.GOOGLE_CLIENT_ID || !process.env.SIIT_ALLOWED_DOMAIN) {
    console.error('Set JWT_SECRET, GOOGLE_CLIENT_ID and SIIT_ALLOWED_DOMAIN in .env');
    process.exit(1);
  }
  app.listen(port, () => console.log(`SoRIDE running at http://localhost:${port}`));
}
module.exports = app;
