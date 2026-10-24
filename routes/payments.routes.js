const router = require('express').Router();
const auth = require('../middleware/auth');
const wrap = require('../middleware/asyncHandler');
const c = require('../controllers/payments.controller');
router.post('/', auth, wrap(c.create));
router.get('/mine', auth, wrap(c.mine));
router.patch('/:id/paid', auth, wrap(c.markPaid));
module.exports = router;
