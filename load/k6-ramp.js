import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:6001';
const API_KEY = __ENV.API_KEY || '';

export const options = {
  stages: [
    { duration: '2m', target: 20 },
    { duration: '5m', target: 80 },
    { duration: '3m', target: 120 },
    { duration: '2m', target: 0 }
  ],
  thresholds: {
    http_req_failed: ['rate<0.03'],
    http_req_duration: ['p(95)<900']
  }
};

function authHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (API_KEY) {
    headers['x-api-key'] = API_KEY;
  }
  return headers;
}

export default function () {
  const health = http.get(`${BASE_URL}/health/ready`);
  check(health, { 'ready <=503': (r) => r.status === 200 || r.status === 503 });

  const list = http.get(`${BASE_URL}/api/properties?limit=50&sortBy=featured`);
  check(list, { 'list 200': (r) => r.status === 200 });

  const search = http.get(
    `${BASE_URL}/api/properties/search?listing=sale&city=Addis&minPrice=100000&maxPrice=20000000`
  );
  check(search, { 'search 200': (r) => r.status === 200 });

  const authProbe = http.get(`${BASE_URL}/api/dashboard/stats`, {
    headers: authHeaders()
  });

  check(authProbe, {
    'dashboard protected': (r) => r.status === 200 || r.status === 401 || r.status === 403
  });

  sleep(1);
}
