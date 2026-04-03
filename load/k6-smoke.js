import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:6001';

export const options = {
  vus: 5,
  duration: '1m',
  thresholds: {
    http_req_failed: ['rate<0.02'],
    http_req_duration: ['p(95)<600']
  }
};

export default function () {
  const res1 = http.get(`${BASE_URL}/health/live`);
  check(res1, {
    'health live 200': (r) => r.status === 200
  });

  const res2 = http.get(`${BASE_URL}/api/properties?limit=20`);
  check(res2, {
    'properties 200': (r) => r.status === 200
  });

  sleep(1);
}
