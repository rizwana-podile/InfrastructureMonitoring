const express = require('express');
const router = express.Router();
const {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncidentStatus,
} = require('../controllers/incidentController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(protect);

router.route('/')
  .get(getIncidents)
  .post(authorize('admin', 'devops'), createIncident);

router.route('/:id')
  .get(getIncidentById);

router.put('/:id/status', authorize('admin', 'devops'), updateIncidentStatus);

module.exports = router;
