const express = require('express');
const router = express.Router();
const {
  getFleetReport,
  getServerReport,
  exportCSV,
} = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/fleet', getFleetReport);
router.get('/server/:id', getServerReport);
router.get('/export/csv', exportCSV);

module.exports = router;
