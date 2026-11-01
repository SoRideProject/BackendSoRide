const router = require('express').Router();
const auth = require('../middleware/auth');
const wrap = require('../middleware/asyncHandler');
const c = require('../controllers/vehicles.controller');
router.post('/', auth, wrap(c.create));
router.get('/mine', auth, wrap(c.mine));
router.delete('/:id', auth, wrap(c.remove));
module.exports = router;
