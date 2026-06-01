import http from 'k6/http';
import { sleep } from 'k6';
import { BASE_URL } from '../k6.config.js';

export const options = {
  scenarios: {
    stress: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '1m',  target: 50  },
        { duration: '1m',  target: 100 },
        { duration: '1m',  target: 200 },
        { duration: '2m',  target: 200 },  // hold at peak
        { duration: '1m',  target: 0   },  // cool down
      ],
    },
  },
  thresholds: {
    // Relaxed — we expect some failures at peak
    http_req_duration: ['p(95)<2000'],
    http_req_failed:   ['rate<0.10'],
  },
};

export default function () {
  // Mix of read and write ops
  http.get(`${BASE_URL}/properties`);
  http.get(`${BASE_URL}/auctions`);
  http.get(`${BASE_URL}/transparency/stats`);
  sleep(0.5);
}
