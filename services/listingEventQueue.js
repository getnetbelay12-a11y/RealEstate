let Queue;
let Worker;
let IORedis;

try {
  ({ Queue, Worker } = require('bullmq'));
  IORedis = require('ioredis');
} catch (_error) {
  Queue = null;
  Worker = null;
  IORedis = null;
}

const QUEUE_NAME = 'listing_events';
const memoryQueue = [];
let redisConnection = null;
let bullQueue = null;

function isBullEnabled() {
  return (
    String(process.env.BULLMQ_ENABLED || 'false').toLowerCase() === 'true' &&
    Boolean(process.env.REDIS_URL) &&
    Boolean(Queue && Worker && IORedis)
  );
}

function getRedisConnection() {
  if (!isBullEnabled()) return null;
  if (redisConnection) return redisConnection;

  redisConnection = new IORedis(process.env.REDIS_URL, {
    maxRetriesPerRequest: null
  });

  return redisConnection;
}

function getBullQueue() {
  if (!isBullEnabled()) return null;
  if (bullQueue) return bullQueue;

  bullQueue = new Queue(QUEUE_NAME, {
    connection: getRedisConnection()
  });

  return bullQueue;
}

async function enqueueListingEvent(event) {
  if (!event || !event.type || !event.propertyId) {
    throw new Error('Invalid listing event payload');
  }

  const normalized = {
    ...event,
    propertyId: String(event.propertyId),
    createdAt: event.createdAt || new Date()
  };

  if (isBullEnabled()) {
    const queue = getBullQueue();
    await queue.add('listing_event', normalized, {
      removeOnComplete: 1000,
      removeOnFail: 1000
    });
    return;
  }

  memoryQueue.push(normalized);
}

function drainListingEvents(maxItems = 50) {
  const limit = Math.max(1, Number(maxItems) || 50);
  return memoryQueue.splice(0, limit);
}

function getQueueSize() {
  return memoryQueue.length;
}

function createBullWorker(processor) {
  if (!isBullEnabled()) return null;

  return new Worker(
    QUEUE_NAME,
    async (job) => processor(job.data),
    {
      connection: getRedisConnection(),
      concurrency: Math.max(1, Number(process.env.LISTING_SYNC_CONCURRENCY || 5))
    }
  );
}

module.exports = {
  enqueueListingEvent,
  drainListingEvents,
  getQueueSize,
  createBullWorker,
  isBullEnabled
};
