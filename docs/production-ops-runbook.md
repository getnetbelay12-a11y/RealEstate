# Shega Production Ops Runbook

## Runtime Targets

- API: `shega-marketplace-api`
- Port: `6001`
- Health:
  - Liveness: `/health/live`
  - Readiness: `/health/ready`

## Deployment

1. Build image:
```bash
docker build -t shega-marketplace-api:latest .
```

2. Prepare secrets file:
- Create `.env.prod` (never commit it).
- Include all required env vars from `.env.example`.

3. Start:
```bash
docker compose -f deploy/docker-compose.prod.yml up -d --build
```

## Monitoring and Alerting

Track:
- `5xx` error rate
- auth/OTP failure rate
- p95 latency for `/api/properties`, `/api/auth/*`, `/api/chats/*`
- DB connection readiness (`/health/ready`)

Recommended alert thresholds:
- readiness failing for >3 minutes
- 5xx rate >2% for >5 minutes
- OTP request spikes above baseline for abuse detection

## Logging

- Structured request logs are emitted with `requestId`.
- Set `REQUEST_LOGGING_ENABLED=true` in production.
- Forward container logs to your centralized system (CloudWatch/Datadog/ELK).

## Backups

Run periodic Mongo backups:
```bash
MONGO_URI="..." BACKUP_RETENTION_DAYS=14 ./scripts/backup-mongodb.sh
```

Store archives in durable off-host/object storage.

## Secrets Management

- Do not store production secrets in repo.
- Use AWS Secrets Manager, GCP Secret Manager, or Vault.
- Rotate:
  - `JWT_SECRET`
  - API keys
  - Cloudinary and Twilio credentials

## Incident Response

1. Check readiness:
```bash
curl -s http://localhost:6001/health/ready
```
2. Inspect logs for latest `requestId`.
3. Roll back to last stable image if error budget is exceeded.
4. If auth abuse: temporarily tighten OTP limits and block offending IPs at edge.
