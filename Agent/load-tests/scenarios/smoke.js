import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, thresholds } from '../k6.config.js';

export const options = {
  vus: 1, duration: '30s',
  thresholds,
};

export default function () {
  const health = http.get(`${BASE_URL.replace('/v1','')}/v1/health`);
  check(health, { 'health ok': (r) => r.status === 200 });

  const props = http.get(`${BASE_URL}/properties`);
  check(props, { 'properties ok': (r) => r.status === 200 });

  const auctions = http.get(`${BASE_URL}/auctions`);
  check(auctions, { 'auctions ok': (r) => r.status === 200 });

  const stats = http.get(`${BASE_URL}/transparency/stats`);
  check(stats, {
    'stats ok': (r) => r.status === 200,
    'has totalAuctions': (r) => JSON.parse(r.body).totalAuctions !== undefined,
  });

  sleep(1);
}
