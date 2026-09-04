const express = require('express');
const router = express.Router();
const {
  startSimulator,
  stopSimulator,
  getSimulatorStatus,
  simulateTick,
} = require('../monitoring/simulatorEngine');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(protect);

router.get('/status', (req, res) => {
  res.status(200).json({ success: true, data: getSimulatorStatus() });
});

router.post('/start', authorize('admin', 'devops'), (req, res) => {
  const { intervalMs } = req.body;
  startSimulator(intervalMs ? parseInt(intervalMs, 10) : undefined);
  res.status(200).json({ success: true, message: 'Simulator started', data: getSimulatorStatus() });
});

router.post('/stop', authorize('admin', 'devops'), (req, res) => {
  stopSimulator();
  res.status(200).json({ success: true, message: 'Simulator stopped', data: getSimulatorStatus() });
});

router.post('/trigger-tick', authorize('admin', 'devops'), async (req, res, next) => {
  try {
    await simulateTick();
    res.status(200).json({ success: true, message: 'Manual simulation tick executed' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
