const {
  drainListingEvents,
  getQueueSize,
  createBullWorker,
  isBullEnabled
} = require('../services/listingEventQueue');
const {
  upsertPropertyToSearch,
  removePropertyFromSearch,
  ensureSearchIndex,
  isSearchSyncEnabled
} = require('../services/searchIndexService');

let timer = null;
let worker = null;

async function processListingEvent(event) {
  if (!event || !event.type || !event.propertyId) return;

  if (event.type === 'property_deleted') {
    await removePropertyFromSearch(event.propertyId);
  } else {
    await upsertPropertyToSearch(event.propertyId);
  }
}

async function processListingEventsBatch() {
  const events = drainListingEvents(100);
  if (events.length === 0) return;

  for (const event of events) {
    try {
      await processListingEvent(event);
    } catch (error) {
      console.error(`[listing-sync] failed to process event ${event.type} for ${event.propertyId}: ${error.message}`);
    }
  }
}

function startListingSyncJob() {
  if (timer || worker) return;

  if (isSearchSyncEnabled()) {
    ensureSearchIndex().catch((error) => {
      console.error(`[listing-sync] ensure index failed: ${error.message}`);
    });
  }

  if (isBullEnabled()) {
    worker = createBullWorker(async (event) => {
      await processListingEvent(event);
    });

    if (worker) {
      worker.on('failed', (job, error) => {
        console.error(`[listing-sync] worker failed job ${job?.id}: ${error.message}`);
      });
      console.log('[listing-sync] BullMQ worker started');
      return;
    }
  }

  const intervalMs = Math.max(1000, Number(process.env.LISTING_SYNC_INTERVAL_MS || 3000));
  console.log(`[listing-sync] interval worker started (interval=${intervalMs}ms)`);

  timer = setInterval(() => {
    processListingEventsBatch().catch((error) => {
      console.error(`[listing-sync] batch failure: ${error.message}`);
    });
  }, intervalMs);
}

function stopListingSyncJob() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }

  if (worker) {
    worker.close().catch((error) => {
      console.error(`[listing-sync] worker close failure: ${error.message}`);
    });
    worker = null;
  }
}

function getListingSyncStatus() {
  return {
    running: Boolean(timer || worker),
    mode: worker ? 'bullmq' : 'interval',
    queueSize: getQueueSize()
  };
}

module.exports = {
  startListingSyncJob,
  stopListingSyncJob,
  processListingEventsBatch,
  getListingSyncStatus
};
