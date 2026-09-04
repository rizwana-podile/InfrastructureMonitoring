const express = require('express');
const router = express.Router();
const { ingestMetric, getMetrics, getLatestMetrics } = require('../controllers/metricController');
const { protect } = require('../middleware/auth');

router.post('/', ingestMetric);
router.get('/', protect, getMetrics);
router.get('/latest', protect, getLatestMetrics);

module.exports = router;
