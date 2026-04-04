# RealEstate Platform

This repository is now the unified production codebase for the real-estate platform:
- Express + MongoDB backend in the repo root
- web starter in [apps/web/README.md](/C:/Projects/RealEstate/apps/web/README.md)
- Expo mobile app in [apps/mobile/README.md](/C:/Projects/RealEstate/apps/mobile/README.md)

The old standalone mobile client from `C:\Projects\RealEstateApp` has been merged into `C:\Projects\RealEstate\apps\mobile` so the project can be built, configured, and deployed from one repo.

Express + MongoDB backend for a trusted real-estate marketplace that supports:
- property sales
- rental listings
- agent workflows
- trust and verification operations

## Core Modules

- Listings and search (including map-ready geo fields)
- Leads, customers, inquiries, and transactions
- Favorites (saved listings)
- Listing fraud reports and moderation workflow
- Verification requests (listing/identity/agent)
- Property viewing scheduling and completion feedback
- Notification jobs (email/telegram/sms hooks)

## Quick Start

1. Install dependencies
```bash
npm install
```

2. Install mobile app dependencies
```bash
npm run mobile:install
```

3. Configure environment
```bash
cp .env.example .env
```

4. Start API
```bash
npm run dev
```

Default API URL: `http://localhost:6001`

5. Start mobile app
```bash
npm run mobile:dev
```

Default mobile API env:
- `EXPO_PUBLIC_API_BASE_URL=http://localhost:6001`
- `EXPO_PUBLIC_API_KEY=<one of API_KEYS>`

## Production Readiness

Use these before a deployment:

```bash
npm run env:summary
npm run validate:production
npm run release:status
TARGET_URL=https://api.example.com npm run smoke:production
```

Production startup now fails fast when `NODE_ENV=production` and required live config is unsafe. Use `npm start` for the guarded path, or `npm run start:unsafe` only as a temporary break-glass option.

Files:
- production env template: [C:\Projects\RealEstate\.env.production.example](C:\Projects\RealEstate\.env.production.example)
- readiness checklist: [C:\Projects\RealEstate\docs\production-readiness-checklist.md](C:\Projects\RealEstate/docs/production-readiness-checklist.md)
- ops runbook: [C:\Projects\RealEstate\docs\production-ops-runbook.md](C:\Projects\RealEstate/docs/production-ops-runbook.md)

## Authentication

This API now supports two auth modes:

1. App user auth (JWT bearer token) via OTP login:
- `POST /api/auth/request-otp`
- `POST /api/auth/verify-otp`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `PATCH /api/auth/me`
- `POST /api/auth/switch-role`
- `POST /api/auth/logout-all`

2. Service auth (API key) via `x-api-key` for backoffice/integrations:
- Enable/disable with `ENABLE_API_KEY_AUTH`
- Configure keys with comma-separated `API_KEYS`

Role-aware access is available for:
- `buyer`
- `seller`
- `landlord`
- `agent`
- `admin`

## Main Endpoints

### Properties
- `POST /api/properties` - Create property (seller/landlord/agent/admin or API key)
- `GET /api/properties` - Public list with filters, sorting, and geo radius support
- `GET /api/properties/search` - Public quick search endpoint
- `GET /api/properties/:id` - Public property details
- `PUT /api/properties/:id` - Update property (owner/admin or API key)
- `DELETE /api/properties/:id` - Delete property (owner/admin or API key)

### Saved Listings (Favorites)
- `POST /api/saved-listings` - Save/favorite a property (JWT or API key)
- `GET /api/saved-listings?userId=...` - List user favorites (JWT or API key)
- `DELETE /api/saved-listings/:id` - Remove favorite (JWT or API key)

### Listing Reports (Fraud/Moderation)
- `POST /api/listing-reports` - Report listing (JWT or API key)
- `GET /api/listing-reports` - List reports (admin or API key)
- `GET /api/listing-reports/:id` - Get report details (admin or API key)
- `PATCH /api/listing-reports/:id/status` - Update report workflow state (admin or API key)

### Verification Requests
- `POST /api/verifications` - Submit verification request (JWT or API key)
- `GET /api/verifications` - List verification requests (admin or API key)
- `GET /api/verifications/:id` - Get request details (admin or API key)
- `PATCH /api/verifications/:id/status` - Approve/reject/update request (admin or API key)

### Property Viewings
- `POST /api/viewings` - Schedule viewing (JWT or API key)
- `GET /api/viewings` - List viewings with filters (JWT/API key; user-scoped for JWT)
- `GET /api/viewings/:id` - Get viewing details (JWT/API key; participant-scoped for JWT)
- `PUT /api/viewings/:id` - Update viewing (JWT/API key; participant-scoped for JWT)
- `POST /api/viewings/:id/complete` - Complete viewing with feedback/rating

### Chat (Basic In-App Messaging)
- `POST /api/chats/conversations` - Create/get direct conversation
- `GET /api/chats/conversations` - List current user conversations
- `GET /api/chats/conversations/:id/messages` - List conversation messages
- `POST /api/chats/conversations/:id/messages` - Send message
- `POST /api/chats/conversations/:id/read` - Mark conversation read

### Real-Time Chat (Socket.IO)
- Socket server runs on the same host/port as the API
- Authenticate socket connection with JWT token in one of:
  - `auth.token` (recommended)
  - `Authorization: Bearer <token>` header
  - `query.token`
- Client events:
  - `chat:join_conversation` `{ conversationId }`
  - `chat:leave_conversation` `{ conversationId }`
  - `chat:send_message` `{ conversationId, text }`
  - `chat:mark_read` `{ conversationId }`
- Server events:
  - `chat:message`
  - `chat:new_message`
  - `chat:conversation_updated`
  - `chat:unread_counter` (conversation + total unread counts)

### Media Pipeline (Cloudinary Signed Uploads)
- `GET /api/media/status` - Check media service readiness
- `POST /api/media/sign-upload` - Generate signed upload params
- `GET /api/media/optimize?publicId=...&width=...&height=...` - Get optimized image URL
- `POST /api/media/delete` - Delete asset (admin)

### Admin Moderation Queue
- `GET /api/admin/moderation/queue` - Unified queue (reports + verification requests)
- `GET /api/admin/moderation/summary` - Moderation counters
- `PATCH /api/admin/moderation/reports/:id` - Moderation decision for listing report
- `PATCH /api/admin/moderation/verifications/:id` - Moderation decision for verification request

### Existing CRM/Broker Modules
- `/api/customers`
- `/api/leads`
- `/api/inquiries`
- `/api/transactions`
- `/api/agents`
- `/api/dashboard`

## Frontend and Mobile Starters

- Web starter: [apps/web/README.md](/C:/Projects/RealEstate/apps/web/README.md)
- Mobile starter: [apps/mobile/README.md](/C:/Projects/RealEstate/apps/mobile/README.md)

## Production Hardening Included

- Security headers via `helmet`
- Global API rate limit + OTP route throttling
- OTP per-phone cooldown (`OTP_MIN_REQUEST_INTERVAL_SECONDS`)
- Request IDs + request logs
- Refresh-token session strategy (rotation + revoke + logout-all)
- Liveness/readiness probes:
  - `/health/live`
  - `/health/ready`
- Graceful shutdown on `SIGTERM`/`SIGINT`

## CI and Ops

- CI pipeline: [.github/workflows/ci.yml](/C:/Projects/RealEstate/.github/workflows/ci.yml)
- Production compose: [deploy/docker-compose.prod.yml](/C:/Projects/RealEstate/deploy/docker-compose.prod.yml)
- Docker image: [Dockerfile](/C:/Projects/RealEstate/Dockerfile)
- Backup script: [backup-mongodb.sh](/C:/Projects/RealEstate/scripts/backup-mongodb.sh)
- Ops runbook: [production-ops-runbook.md](/C:/Projects/RealEstate/docs/production-ops-runbook.md)
- Readiness checklist: [production-readiness-checklist.md](/C:/Projects/RealEstate/docs/production-readiness-checklist.md)

## Example Filters

Properties:
`?listingType=sale&propertyType=house&city=Addis+Ababa&minPrice=100000&maxPrice=500000&minArea=80&bedrooms=2&verifiedOnly=true&sortBy=featured`

Map + radius:
`?lat=8.9806&lng=38.7578&radiusKm=8`

Leads:
`?status=new&interestType=buy&source=website`

Inquiries:
`?status=follow_up&inquiryType=buying`

## Listing Lifecycle and Trust Notes

- New listings auto-get `expiresAt` (30 days from listing date)
- Daily job marks due listings as `expired`
- Verification requests can set listing state to `pending`, `verified`, or `rejected`
- Featured/boosted flags auto-disable when their window ends
