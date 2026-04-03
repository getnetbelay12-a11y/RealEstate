# Shega Phase 1 Execution Plan (Ethiopia)

## Objective
Launch a trusted marketplace MVP for Ethiopia where users can:
- find properties for sale/rent
- list properties as seller/landlord/agent
- contact listing hosts
- request property visits

Phase 1 priority is speed + trust fundamentals, not full transaction closure.

## Scope (Phase 1)

### 1) Discovery (Buyer/Renter)
- [x] Search listings with filters (`for sale`, `for rent`, `sold`)
- [x] Property type filtering
- [x] City + Addis mini-city support
- [x] List and map views
- [x] Favorites (local UI + backend-ready patterns)

### 2) Supply (Seller/Landlord/Agent)
- [x] OTP login and role-aware session
- [x] Create listing from mobile app
- [x] Listing media via URL inputs
- [ ] Signed upload flow in app (Cloudinary direct upload)

### 3) Communication
- [x] Contact agent button creates/opens conversation
- [x] In-app chat modal with message send
- [ ] Conversation inbox screen polish for production UX

### 4) Visit Workflow
- [ ] Add "Request Visit" action in listing card
- [ ] Submit schedule request to `/api/viewings`
- [ ] My viewings screen (upcoming/completed)

### 5) Trust Layer (Minimum)
- [x] Listing report endpoint integrated in platform backend
- [x] Verification status shown in card metadata
- [ ] Verified badge prioritization in ranking
- [ ] Mandatory listing freshness/expiry indicator in UI

## Ethiopia Location Rules
- City is required.
- Mini-city is optional globally, but strongly encouraged.
- For `Addis Ababa`, mini-city selection uses curated area list:
  - Bole, Yeka, Kirkos, Arada, Lideta, Kolfe Keranio, Nifas Silk-Lafto, Akaky Kaliti, Gullele, Addis Ketema, Lemi Kura clusters.

## API Contracts Used
- Listings: `GET /api/properties`, `POST /api/properties`
- Auth: `POST /api/auth/request-otp`, `POST /api/auth/verify-otp`
- Chat: `POST /api/chats/conversations`, `GET/POST /api/chats/conversations/:id/messages`
- Viewings: `POST /api/viewings`, `GET /api/viewings`

## Phase 1 Exit Criteria
- User can search by city + mini-city and see matching properties.
- User can contact listing host from listing card.
- Seller/agent can publish sale/rent listings with photos.
- User can request a property viewing and track status.
- Core flows pass manual E2E on iOS/Android via Expo.

## Next Implementation Block (Immediate)
1. Add `Request Visit` flow in mobile listing card.
2. Add `My Viewings` screen and status chips.
3. Add signed photo upload (Cloudinary) into create listing modal.
4. Tighten search ranking to boost verified + fresh listings.
