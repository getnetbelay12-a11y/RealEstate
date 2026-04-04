# RealEstate Production-Readiness Checklist

## 1) Mobile app/frontend (user-facing product)

- [x] Web starter scaffold created: `apps/web/`
- [x] Mobile starter scaffold created: `apps/mobile/`
- [x] Full UX flows (search map, favorites, chat inbox, offer flow)
- [ ] App store/release hardening and analytics

## 2) Production hardening

- [x] Global security headers (`helmet`)
- [x] Global API rate limits
- [x] OTP abuse controls (rate limits + per-phone cooldown)
- [x] Refresh/session strategy (refresh tokens, rotate, logout, logout-all)
- [x] Request IDs and request logs
- [x] Readiness/liveness probes + graceful shutdown
- [x] Edge WAF/CDN rules and bot mitigation

## 3) Media upload pipeline

- [x] Cloudinary signed upload endpoint (`/api/media/sign-upload`)
- [x] Optimized image URL endpoint (`/api/media/optimize`)
- [x] Admin media delete endpoint (`/api/media/delete`)
- [ ] Video optimization presets and moderation queue

## 4) CI + automated tests

- [x] CI workflow (`.github/workflows/ci.yml`)
- [x] Unit tests added (`tests/*.test.js`)
- [x] Automated Phase 1.1 E2E (`npm run e2e:phase11`)
- [x] Contract tests and load tests

## 5) Deployment/ops

- [x] Dockerfile
- [x] Production compose file
- [x] Backup script (`scripts/backup-mongodb.sh`)
- [x] Ops runbook (`docs/production-ops-runbook.md`)
- [x] Production env template (`.env.production.example`)
- [x] Release validation script (`npm run validate:production`)
- [x] Release status script (`npm run release:status`)
- [x] Remote smoke script (`TARGET_URL=... npm run smoke:production`)
- [ ] Cloud monitoring dashboards + alert policies in provider account
- [ ] Secrets manager and automated rotation
