const express = require('express');
const router = express.Router();
const {
  getAlerts,
  getAlertById,
  acknowledgeAlert,
  resolveAlert,
  reopenAlert,
  addAlertNote,
} = require('../controllers/alertController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(protect);

router.get('/', getAlerts);
router.get('/:id', getAlertById);
router.put('/:id/acknowledge', authorize('admin', 'devops'), acknowledgeAlert);
router.put('/:id/resolve', authorize('admin', 'devops'), resolveAlert);
router.put('/:id/reopen', authorize('admin', 'devops'), reopenAlert);
router.post('/:id/notes', addAlertNote);

module.exports = router;
