const router = require('express').Router();
const wrap = require('../middleware/asyncHandler');
router.post('/google', wrap(require('../controllers/auth.controller').google));
module.exports = router;
