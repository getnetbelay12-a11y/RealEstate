# RealEstate Mobile App

Unified mobile client for the real-estate platform. This app now lives inside the main `RealEstate` repo and replaces the older mobile starter shell.

## Run

```bash
cd apps/mobile
npm install
npm run dev
```

## Environment

Set these before running on a simulator or device:

```bash
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:6001
EXPO_PUBLIC_API_KEY=replace-with-mobile-service-key
```

Examples:
- Android emulator: `http://10.0.2.2:6001`
- iOS simulator: `http://127.0.0.1:6001`
- Physical device: `http://YOUR-LAN-IP:6001`

## Current features

- Dashboard summary
- Property browsing
- Property detail view
- Property creation
- Lead inbox
- Lead creation
- Inquiry inbox
- Transactions and commissions

## Notes

- Some internal workflows use API-key protected endpoints, so `EXPO_PUBLIC_API_KEY` is recommended for local and staging mobile testing.
- For production, point `EXPO_PUBLIC_API_BASE_URL` at the deployed API origin.
