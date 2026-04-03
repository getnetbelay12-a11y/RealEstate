const crypto = require('crypto');

function attachRequestId(req, res, next) {
  const incomingRequestId = req.header('x-request-id');
  const requestId = incomingRequestId || crypto.randomUUID();

  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);

  next();
}

function requestLogger(req, res, next) {
  if (process.env.REQUEST_LOGGING_ENABLED === 'false') {
    return next();
  }

  const startedAt = Date.now();
  const { method, originalUrl } = req;

  res.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    console.log(
      `[${new Date().toISOString()}] ${method} ${originalUrl} ${res.statusCode} ${durationMs}ms requestId=${req.requestId}`
    );
  });

  next();
}

module.exports = {
  attachRequestId,
  requestLogger
};
