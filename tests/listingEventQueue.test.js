const test = require('node:test');
const assert = require('node:assert/strict');

const {
  enqueueListingEvent,
  drainListingEvents,
  getQueueSize
} = require('../services/listingEventQueue');

test('listing event queue enqueues and drains in FIFO order', async () => {
  // Reset shared queue for deterministic test.
  drainListingEvents(1000);

  await enqueueListingEvent({ type: 'property_created', propertyId: 'p1' });
  await enqueueListingEvent({ type: 'property_updated', propertyId: 'p2' });

  assert.equal(getQueueSize(), 2);

  const events = drainListingEvents(2);
  assert.equal(events.length, 2);
  assert.equal(events[0].type, 'property_created');
  assert.equal(events[0].propertyId, 'p1');
  assert.equal(events[1].type, 'property_updated');
  assert.equal(events[1].propertyId, 'p2');
  assert.equal(getQueueSize(), 0);
});

test('listing event queue rejects malformed events', async () => {
  await assert.rejects(
    enqueueListingEvent({ type: 'property_created' }),
    /Invalid listing event payload/
  );
  await assert.rejects(
    enqueueListingEvent({ propertyId: 'x' }),
    /Invalid listing event payload/
  );
});
