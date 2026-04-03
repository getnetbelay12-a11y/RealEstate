# Marketplace MVP Roadmap

## Product Scope

This backend supports a unified real-estate ecosystem for:
- buyers and sellers
- renters and landlords
- real-estate agents

The MVP focus is trust-first marketplace execution:
- high-quality listing intake
- fast search and communication
- verification and moderation workflows

## Role Flows

### Seller / Landlord
- Create listing with media, pricing, and location data
- Submit verification request for listing/identity
- Receive inquiries and schedule viewings
- Update listing status (`available`, `pending`, `sold`, `rented`, `withdrawn`, `expired`)

### Buyer / Renter
- Search listings with filters and map radius
- Save listings (favorites)
- Request/schedule property viewings
- Report suspicious listings

### Agent / Operations
- Manage assigned leads and inquiries
- Review fraud reports
- Process verification requests
- Track conversion through transaction records

## Data Model (Current + MVP Trust Layer)

- `User`
- `OtpCode`
- `Property`
- `Agent`
- `Customer`
- `Lead`
- `Inquiry`
- `Transaction`
- `PropertyViewing`
- `SavedListing`
- `ListingReport`
- `VerificationRequest`
- `ChatConversation`
- `ChatMessage`

## Phase Plan

### Phase 1: Marketplace Core
- Property listing CRUD
- Search/filter/map discovery
- Leads, inquiries, and agent assignment
- OTP auth + JWT + role-based permissions
- Basic in-app messaging API
- Admin moderation queue API

### Phase 2: Trust + Workflow
- Verification requests and listing verification state
- Saved listings (favorites)
- Fraud reporting and moderation status tracking
- Viewing scheduling and completion feedback
- Listing expiration control

### Phase 3: Monetization + Transactions
- Boost/featured listing windows
- Agent subscription controls (plan limits/entitlements)
- Digital agreements and payment rails integration

## Immediate Next Engineering Tasks

1. Add WebSocket delivery + typing indicators + presence for chat.
2. Add media upload flow (S3/Cloudinary signed upload URLs).
3. Build admin UI for verification/report moderation operations.
4. Add saved-search alerts and push notifications.
5. Add automated tests for auth/chat/moderation APIs.
