const router = require('express').Router();
const auth = require('../middleware/auth');
const wrap = require('../middleware/asyncHandler');
const c = require('../controllers/students.controller');
router.get('/me', auth, wrap(c.me));
router.patch('/me', auth, wrap(c.updateMe));
module.exports = router;
