import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, authHeaders } from '../k6.config.js';
import { registerAndLogin } from '../helpers/auth.js';
import { futureTime } from '../helpers/data.js';

export const options = {
  scenarios: {
    bidding: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '20s', target: 10 },
        { duration: '1m',  target: 30 },
        { duration: '20s', target: 0  },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<1000'],
    http_req_failed:   ['rate<0.05'],
  },
};

export function setup() {
  // Register a seller and create a property + active auction
  const sellerToken = registerAndLogin();

  // Create property
  const propRes = http.post(`${BASE_URL}/properties`, JSON.stringify({
    title: 'Load Test Property', type: 'residential',
    address: '1 Load Test St', city: 'Mumbai',
    state: 'Maharashtra', pincode: '400001',
    reservePrice: 5000000, price: 5000000,
  }), { headers: authHeaders(sellerToken) });

  const propertyId = JSON.parse(propRes.body)?.data?.id;

  // Create auction starting now (or 1 second in future)
  const auctionRes = http.post(`${BASE_URL}/auctions`, JSON.stringify({
    propertyId,
    startTime: futureTime(1000),
    endTime: futureTime(3600000),
    reservePrice: 5000000,
    minBidIncrement: 50000,
    depositAmount: 250000,
    autoExtendEnabled: true,
    autoExtendDuration: 300,
    maxAutoExtensions: 5,
  }), { headers: authHeaders(sellerToken) });

  const auctionId = JSON.parse(auctionRes.body)?.auctionId;
  return { auctionId, baseAmount: 5000000 };
}

export default function (data) {
  // Each VU registers as a buyer and places a bid
  const token = registerAndLogin();
  if (!token || !data.auctionId) { sleep(1); return; }

  // Escalating bid amounts with jitter to avoid exact ties
  const amount = data.baseAmount + (Math.floor(Math.random() * 20) + 1) * 50000;

  const bidRes = http.post(`${BASE_URL}/bids/place`, JSON.stringify({
    auctionId: data.auctionId,
    amount,
  }), { headers: authHeaders(token) });

  // 201 = placed, 409 = outbid (both are valid outcomes under load)
  check(bidRes, {
    'bid accepted or outbid': (r) => r.status === 201 || r.status === 409,
    'not 500': (r) => r.status !== 500,
  });

  // View bid history after placing
  const history = http.get(`${BASE_URL}/bids/history/${data.auctionId}`);
  check(history, { 'bid history ok': (r) => r.status === 200 });

  sleep(Math.random() * 2 + 0.5);
}
