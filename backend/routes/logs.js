const express = require('express');
const router = express.Router();
const { getLogs, createLog } = require('../controllers/logController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getLogs)
  .post(createLog);

module.exports = router;
