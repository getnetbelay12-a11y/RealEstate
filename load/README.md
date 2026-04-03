# Shega Load Testing

Uses [k6](https://k6.io/).

## Install k6

macOS:
```bash
brew install k6
```

## Smoke test

```bash
k6 run load/k6-smoke.js
```

## Ramp test

```bash
BASE_URL=http://localhost:6001 API_KEY=your_key k6 run load/k6-ramp.js
```

## Targets

- `http_req_failed < 3%`
- `p95 < 900ms` for core read endpoints
