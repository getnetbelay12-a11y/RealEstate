const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

router.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'shega-marketplace-api',
    timestamp: new Date().toISOString()
  });
});

router.get('/live', (_req, res) => {
  res.json({
    status: 'alive',
    timestamp: new Date().toISOString()
  });
});

router.get('/ready', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  const appShuttingDown = Boolean(req.app.locals.isShuttingDown);

  if (!dbReady || appShuttingDown) {
    return res.status(503).json({
      status: 'not_ready',
      dbReady,
      appShuttingDown,
      timestamp: new Date().toISOString()
    });
  }

  return res.json({
    status: 'ready',
    dbReady,
    appShuttingDown,
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
