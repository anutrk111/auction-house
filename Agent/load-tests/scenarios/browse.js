import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL } from '../k6.config.js';

export const options = {
  scenarios: {
    browse: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 20 },
        { duration: '1m',  target: 50 },
        { duration: '30s', target: 0  },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed:   ['rate<0.01'],
  },
};

export default function () {
  // Browse property list
  const props = http.get(`${BASE_URL}/properties?page=1&limit=20`);
  check(props, { 'property list 200': (r) => r.status === 200 });

  // Browse a specific property if any returned
  const body = JSON.parse(props.body || '{}');
  if (body.data && body.data.length > 0) {
    const id = body.data[0].id;
    const detail = http.get(`${BASE_URL}/properties/${id}`);
    check(detail, { 'property detail 200': (r) => r.status === 200 });
  }

  sleep(Math.random() * 2 + 1);

  // Browse auction list
  const auctions = http.get(`${BASE_URL}/auctions`);
  check(auctions, { 'auction list 200': (r) => r.status === 200 });

  if (Array.isArray(JSON.parse(auctions.body || '[]')) && JSON.parse(auctions.body).length > 0) {
    const auctionId = JSON.parse(auctions.body)[0].id;
    const bids = http.get(`${BASE_URL}/bids/history/${auctionId}`);
    check(bids, { 'bid history 200': (r) => r.status === 200 });
  }

  sleep(Math.random() * 3 + 1);
}
