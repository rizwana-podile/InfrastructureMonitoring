const express = require('express');
const router = express.Router();
const {
  getServers,
  getServerById,
  createServer,
  updateServer,
  deleteServer,
  toggleMonitoring,
  pingServer,
} = require('../controllers/serverController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(protect);

router.route('/')
  .get(getServers)
  .post(authorize('admin', 'devops'), createServer);

router.route('/:id')
  .get(getServerById)
  .put(authorize('admin', 'devops'), updateServer)
  .delete(authorize('admin'), deleteServer);

router.patch('/:id/toggle-monitoring', authorize('admin', 'devops'), toggleMonitoring);
router.post('/:id/ping', pingServer);

module.exports = router;
