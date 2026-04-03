# Shega Cloudflare WAF Rules (Recommended Baseline)

## Managed Rules

Enable:
- Cloudflare Managed Ruleset
- OWASP Core Ruleset (sensitivity: medium)
- Bot Fight Mode (or Super Bot Fight if available)

## Rate Limiting Rules

1. OTP request protection
- Expression:
  - `(http.request.uri.path eq "/api/auth/request-otp" and http.request.method eq "POST")`
- Threshold:
  - 5 requests per 10 minutes per IP
- Action:
  - Managed Challenge

2. OTP verify brute-force protection
- Expression:
  - `(http.request.uri.path eq "/api/auth/verify-otp" and http.request.method eq "POST")`
- Threshold:
  - 20 requests per 10 minutes per IP
- Action:
  - Block for 10 minutes

3. Global API abuse protection
- Expression:
  - `(starts_with(http.request.uri.path, "/api/"))`
- Threshold:
  - 1000 requests per 15 minutes per IP
- Action:
  - Managed Challenge

## Custom Firewall Rules

1. Block non-Ethiopia traffic on auth endpoints (optional)
- `(ip.geoip.country ne "ET" and starts_with(http.request.uri.path, "/api/auth/"))`
- Action: Managed Challenge

2. Block known bad user agents
- `(lower(http.user_agent) contains "sqlmap" or lower(http.user_agent) contains "nikto")`
- Action: Block

3. Allow health checks from load balancer
- Source IP allow-list for `/health/live` and `/health/ready`.

## Notes

- Run in log/challenge mode for 48 hours before hard block on new rules.
- Monitor false positives before tightening thresholds.
