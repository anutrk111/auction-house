import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL, defaultHeaders } from '../k6.config.js';
import { randomEmail, randomPhone, randomName } from './data.js';

export function registerAndLogin() {
  const email = randomEmail();
  const phone = randomPhone();
  http.post(`${BASE_URL}/auth/register`, JSON.stringify({
    fullName: randomName(), email, phone,
    password: 'Load@123456', acceptTerms: true, consentForDpdp: true,
  }), { headers: defaultHeaders });

  const loginRes = http.post(`${BASE_URL}/auth/login`, JSON.stringify({
    email, password: 'Load@123456',
  }), { headers: defaultHeaders });

  check(loginRes, { 'login ok': (r) => r.status === 200 });
  return JSON.parse(loginRes.body)?.data?.accessToken || '';
}

export function loginAs(email, password) {
  const res = http.post(`${BASE_URL}/auth/login`,
    JSON.stringify({ email, password }),
    { headers: defaultHeaders });
  return JSON.parse(res.body)?.data?.accessToken || '';
}
