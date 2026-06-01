import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, authHeaders } from '../k6.config.js';
import { registerAndLogin } from '../helpers/auth.js';

export const options = {
  scenarios: {
    auth: {
      executor: 'constant-arrival-rate',
      rate: 10,         // 10 iterations per second
      timeUnit: '1s',
      duration: '1m',
      preAllocatedVUs: 20,
      maxVUs: 50,
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed:   ['rate<0.02'],
  },
};

export default function () {
  const token = registerAndLogin();

  if (token) {
    const profile = http.get(`${BASE_URL}/auth/profile`,
      { headers: authHeaders(token) });
    check(profile, {
      'profile 200': (r) => r.status === 200,
      'email present': (r) => !!JSON.parse(r.body)?.data?.email,
    });
  }

  sleep(1);
}
