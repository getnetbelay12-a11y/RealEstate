require('dotenv').config();

const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const connectDB = require('./config/db');
const { validateEnv } = require('./config/validateEnv');
const { buildCorsOptions } = require('./config/cors');
const { attachRequestId, requestLogger } = require('./middleware/requestMeta');
const { globalApiLimiter } = require('./middleware/rateLimiters');

const propertyRoutes = require('./routes/propertyRoutes');
const customerRoutes = require('./routes/customerRoutes');
const leadRoutes = require('./routes/leadRoutes');
const inquiryRoutes = require('./routes/inquiryRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const agentRoutes = require('./routes/agentRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const healthRoutes = require('./routes/healthRoutes');
const telegramBotRoutes = require('./routes/telegramBotRoutes');
const savedListingRoutes = require('./routes/savedListingRoutes');
const listingReportRoutes = require('./routes/listingReportRoutes');
const verificationRoutes = require('./routes/verificationRoutes');
const propertyViewingRoutes = require('./routes/propertyViewingRoutes');
const authRoutes = require('./routes/authRoutes');
const chatRoutes = require('./routes/chatRoutes');
const adminModerationRoutes = require('./routes/adminModerationRoutes');
const mediaRoutes = require('./routes/mediaRoutes');
const offerRoutes = require('./routes/offerRoutes');
const searchRoutes = require('./routes/searchRoutes');
const { initSocketServer } = require('./services/socketServer');

const startReminderJobs = require('./jobs/reminderJob');
const startPropertyJobs = require('./jobs/propertyJob');
const { startListingSyncJob, stopListingSyncJob } = require('./jobs/listingSyncJob');

const app = express();
const httpServer = http.createServer(app);
app.locals.isShuttingDown = false;

const envErrors = validateEnv();
if (envErrors.length > 0) {
  console.error('Invalid environment configuration:');
  envErrors.forEach((error) => console.error(` - ${error}`));
  process.exit(1);
}

const trustProxySetting = process.env.TRUST_PROXY;
if (trustProxySetting === undefined) {
  app.set('trust proxy', 1);
} else if (trustProxySetting === 'false') {
  app.set('trust proxy', false);
} else if (/^\d+$/.test(trustProxySetting)) {
  app.set('trust proxy', Number(trustProxySetting));
} else {
  app.set('trust proxy', trustProxySetting);
}
app.disable('x-powered-by');
app.use(attachRequestId);
app.use(requestLogger);
app.use(
  helmet({
    crossOriginResourcePolicy: false
  })
);
app.use(cors(buildCorsOptions()));

const bodyLimitMb = Number(process.env.BODY_LIMIT_MB || 15);
app.use(express.json({ limit: `${bodyLimitMb}mb` }));

app.use('/api', globalApiLimiter);

app.use('/api/properties', propertyRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/inquiries', inquiryRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/saved-listings', savedListingRoutes);
app.use('/api/listing-reports', listingReportRoutes);
app.use('/api/verifications', verificationRoutes);
app.use('/api/viewings', propertyViewingRoutes);
app.use('/api/admin/moderation', adminModerationRoutes);
app.use('/health', healthRoutes);
app.use('/telegram-webhook', telegramBotRoutes);
app.use('/site', express.static(path.join(__dirname, 'apps/web/public')));
app.use('/internal', express.static(path.join(__dirname, 'apps/web')));
app.use('/customer', express.static(path.join(__dirname, 'apps/web/public')));

app.get('/console', (_req, res) => {
  res.redirect('/internal');
});

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'apps/web/public/index.html'));
});

app.use((req, res) => {
  res.status(404).json({
    message: 'Route not found',
    requestId: req.requestId
  });
});

app.use((err, req, res, _next) => {
  console.error('Global Error:', err.message);

  const statusCode = err.statusCode || 500;
  const payload = {
    message: statusCode >= 500 ? 'Something went wrong' : err.message,
    requestId: req.requestId
  };

  if (process.env.NODE_ENV !== 'production') {
    payload.error = err.message;
  }

  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json(payload);
  }

  res.status(statusCode).json({
    ...payload
  });
});

const PORT = process.env.PORT || 6001;
const shutdownTimeoutMs = Number(process.env.GRACEFUL_SHUTDOWN_TIMEOUT_MS || 10000);

async function bootstrap() {
  await connectDB();

  startReminderJobs();
  startPropertyJobs();
  startListingSyncJob();

  initSocketServer(httpServer);

  httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });

  function handleShutdown(signal) {
    return () => {
      if (app.locals.isShuttingDown) return;

      app.locals.isShuttingDown = true;
      console.log(`${signal} received. Starting graceful shutdown...`);

      const forceExit = setTimeout(() => {
        console.error('Graceful shutdown timeout reached. Forcing exit.');
        process.exit(1);
      }, shutdownTimeoutMs);
      forceExit.unref();

      httpServer.close(async () => {
        try {
          stopListingSyncJob();
          await mongoose.connection.close(false);
          console.log('MongoDB connection closed.');
          process.exit(0);
        } catch (error) {
          console.error('Error during shutdown:', error.message);
          process.exit(1);
        }
      });
    };
  }

  process.on('SIGTERM', handleShutdown('SIGTERM'));
  process.on('SIGINT', handleShutdown('SIGINT'));
}

bootstrap().catch((error) => {
  console.error('Server bootstrap failed:', error.message);
  process.exit(1);
});
