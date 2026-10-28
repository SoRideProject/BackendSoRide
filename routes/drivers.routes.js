const router = require('express').Router();
const auth = require('../middleware/auth');
const wrap = require('../middleware/asyncHandler');
const c = require('../controllers/drivers.controller');
router.post('/', auth, wrap(c.register));
router.get('/me', auth, wrap(c.me));
router.patch('/me', auth, wrap(c.update));
module.exports = router;
