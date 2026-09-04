const express = require('express');
const router = express.Router();
const {
  getExecutiveOverview,
  getServerDashboard,
  getAlertsIncidentsSummary,
} = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/overview', getExecutiveOverview);
router.get('/server/:id', getServerDashboard);
router.get('/alerts-incidents', getAlertsIncidentsSummary);

module.exports = router;
