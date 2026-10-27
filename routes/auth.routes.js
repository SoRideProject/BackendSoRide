const router = require('express').Router();
const wrap = require('../middleware/asyncHandler');
router.post('/signup', wrap(require('../controllers/auth.controller').signup));
router.post('/google', wrap(require('../controllers/auth.controller').google));
module.exports = router;
