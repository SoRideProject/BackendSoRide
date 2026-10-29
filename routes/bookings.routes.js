const router = require('express').Router();
const auth = require('../middleware/auth');
const wrap = require('../middleware/asyncHandler');
const c = require('../controllers/bookings.controller');
router.get('/mine', auth, wrap(c.mine));
router.patch('/:id/cancel', auth, wrap(c.cancel));
router.patch('/:id/status', auth, wrap(c.setStatus));
module.exports = router;
