const express = require('express');
const router = express.Router();
const {
  getThresholds,
  updateGlobalThresholds,
  updateServerThreshold,
  deleteServerThreshold,
} = require('../controllers/thresholdController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(protect);

router.get('/', getThresholds);
router.put('/global', authorize('admin'), updateGlobalThresholds);
router.put('/server/:serverId', authorize('admin'), updateServerThreshold);
router.delete('/server/:serverId', authorize('admin'), deleteServerThreshold);

module.exports = router;
