const express = require('express');
const router = express.Router();
const {
  getServices,
  createService,
  checkServiceHealth,
  deleteService,
} = require('../controllers/serviceController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(protect);

router.route('/')
  .get(getServices)
  .post(authorize('admin', 'devops'), createService);

router.post('/:id/check', checkServiceHealth);
router.delete('/:id', authorize('admin'), deleteService);

module.exports = router;
