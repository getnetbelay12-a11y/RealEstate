# Shega Architecture Implementation Spec (V1)

## Target
Ethiopia-focused Zillow/Redfin-style marketplace with:
- verified listings
- map + filter search
- chat + visit scheduling
- scalable ingestion/indexing architecture

## Implemented Foundations

### Listing Event Pipeline
- Property create/update/delete now emits queue events:
  - `property_created`
  - `property_updated`
  - `property_deleted`
- In-memory queue: `services/listingEventQueue.js`
- Worker: `jobs/listingSyncJob.js`
- Sync boundary: `services/searchIndexService.js`

### Search Sync (OpenSearch-ready)
- Optional sync enabled via:
  - `SEARCH_SYNC_ENABLED=true`
  - `SEARCH_ENGINE_URL`
  - `SEARCH_INDEX_NAME`
  - `SEARCH_API_KEY` or `SEARCH_USERNAME`/`SEARCH_PASSWORD`
- Worker upserts/deletes listing documents in index.

## Mobile (Phase 1)

### Search Experience
- Listing type selector: `For sale / For rent / Sold`
- Property type, rooms, price filters
- Ethiopia city + Addis mini-city targeting
- List/map toggle with `react-native-maps`

### Supply + Communication
- Seller/agent listing creation in app
- Contact agent starts conversation directly
- Chat modal for quick messaging

### Visit Workflow
- `Request Visit` action on listing cards
- Submits to `POST /api/viewings`
- `My Visits` screen reads from `GET /api/viewings`

### Media Upload Path
- Create-listing supports image source URLs.
- For authenticated flows, app requests `/api/media/sign-upload`
  then uploads to Cloudinary using signed payload.
- Falls back to raw URL if upload fails, to avoid blocking publish.

## Next Build Steps
1. Replace in-memory queue with Redis/BullMQ for durability.
2. Add dedicated OpenSearch query endpoint for map bounding box + filters.
3. Add Cloudinary upload from device image picker (not URL-only).
4. Add moderation dashboard view for listing verification and reports.
5. Add saved-search alerts and push notification workers.
