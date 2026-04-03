# Ethiopia Zillow-Style Blueprint

## Goal

Build a trusted, mobile-first marketplace for Ethiopia with Zillow/Redfin/Realtor-level experience:
- best listing discovery
- fast communication and tour scheduling
- trust and anti-fraud controls
- structured buy/sell/rent workflows

## What "Like Zillow/Redfin/Realtor" Means

1. Fast map + filter search with saved searches and instant alerts.
2. High listing quality (freshness, verification, and rich media).
3. End-to-end user journey (discover -> contact -> tour -> offer -> close).
4. Agent productivity tools (lead inbox, response SLA, analytics).
5. Strong trust signals (verified badges, report moderation, audit trail).

## Ethiopia Localization Requirements

1. Android-first, low-bandwidth UX (image compression, lazy loading, skeleton UI).
2. Local language support from day one: Amharic + English; add Afaan Oromo next.
3. Ethiopia geographies in filters: city/sub-city/woreda with map pin fallback.
4. Payments and fees through locally adopted rails (telebirr/EthSwitch-ready flow).
5. OTP delivery strategy with Ethiopia SMS constraints and provider fallback.

## Product Phases

### Phase 1 (0-10 weeks): Marketplace Core
- Phone OTP auth + role-based accounts (`buyer`, `seller`, `landlord`, `agent`, `admin`)
- Property create/list/search/map endpoints
- Favorites, reports, verification request submission
- Basic in-app chat and viewing scheduling
- Admin moderation queue for reports/verifications

### Phase 2 (10-20 weeks): Trust + Workflow
- Verification operations console (approve/reject with evidence log)
- Listing quality engine (expiry, stale detection, duplicate detection)
- Agent lead pipeline and response-time scoring
- Offer workflow (`offer_sent`, `countered`, `accepted`, `rejected`)
- Rating/review system after closed deal or completed viewing

### Phase 3 (20+ weeks): Monetization + Intelligence
- Boosted and featured listing packages
- Agent subscription plans and limits
- Market insights dashboard (city trends, median price/sqm, days-on-market)
- Automated valuation beta (Ethiopia "Home Estimate") using local comps
- Deposit/booking/payment flows where regulation and rails allow

## Current Backend Status (This Repo)

Already present:
- Listings, leads, inquiries, transactions, agents, dashboard
- Saved listings, listing reports, verification requests, property viewings
- Listing verification fields, expiry lifecycle, geo-indexed map search support
- OTP auth + JWT role accounts (`buyer`, `seller`, `landlord`, `agent`, `admin`)
- Basic chat conversations/messages API
- Admin moderation queue API

Next backend priorities:
1. Media upload pipeline (S3/Cloudinary signed uploads).
2. Real-time chat delivery (WebSocket + unread counts + notifications).
3. Saved-search alerts job and push notification delivery.
4. Offer negotiation endpoints and status machine.
5. Agent response-SLA and quality scoring.

## Non-Negotiable Quality Metrics

1. Median response time to inquiry under 10 minutes for active agents.
2. 90%+ of active listings updated or re-verified every 30 days.
3. Fake/outdated listing takedown SLA under 24 hours.
4. Search p95 latency under 300ms for standard filters.
5. Crash-free mobile sessions above 99.5%.
