#!/usr/bin/env node
// Node.js smoke test — runs without k6, uses native fetch (Node 18+)
// Usage: node scripts/smoke-test.mjs [BASE_URL]
// Exit code 0 = all checks passed, 1 = any failure

const BASE = process.argv[2] || 'http://localhost:4000/v1';
const results = [];

async function check(name, fn) {
  try {
    const ok = await fn();
    results.push({ name, ok });
    console.log(ok ? '✓' : '✗', name);
  } catch (e) {
    results.push({ name, ok: false, error: e.message });
    console.log('✗', name, '-', e.message);
  }
}

// Health checks
await check('GET /health returns ok', async () => {
  const r = await fetch(`${BASE}/health`);
  const b = await r.json();
  return r.status === 200 && b.status === 'ok';
});

await check('GET /health/ready returns 200', async () => {
  const r = await fetch(`${BASE}/health/ready`);
  return r.status === 200;
});

// Public endpoints
await check('GET /properties returns array', async () => {
  const r = await fetch(`${BASE}/properties`);
  const b = await r.json();
  return r.status === 200 && Array.isArray(b.data);
});

await check('GET /auctions returns array', async () => {
  const r = await fetch(`${BASE}/auctions`);
  const b = await r.json();
  return r.status === 200 && Array.isArray(b);
});

await check('GET /transparency/stats returns counts', async () => {
  const r = await fetch(`${BASE}/transparency/stats`);
  const b = await r.json();
  return r.status === 200 && b.totalAuctions !== undefined;
});

// Auth guard check
await check('GET /auth/profile without token returns 401', async () => {
  const r = await fetch(`${BASE}/auth/profile`);
  return r.status === 401;
});

await check('GET /admin/dashboard without token returns 401', async () => {
  const r = await fetch(`${BASE}/admin/dashboard`);
  return r.status === 401;
});

// Register + login flow
const email = `smoke_${Date.now()}@example.com`;
let token = '';
await check('POST /auth/register creates user', async () => {
  const r = await fetch(`${BASE}/auth/register`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullName: 'Smoke Test', email,
      phone: `+91${Date.now()}`.slice(0,13),
      password: 'Smoke@123456', role: 'buyer', acceptTerms: true, consentForDpdp: true }),
  });
  return r.status === 201;
});

await check('POST /auth/login returns token', async () => {
  const r = await fetch(`${BASE}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Smoke@123456' }),
  });
  const b = await r.json();
  token = b?.data?.accessToken || '';
  return r.status === 200 && !!token;
});

await check('GET /auth/profile with token returns email', async () => {
  const r = await fetch(`${BASE}/auth/profile`,
    { headers: { Authorization: `Bearer ${token}` } });
  const b = await r.json();
  return r.status === 200 && b?.data?.email === email;
});

// Summary
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length > 0) {
  console.log('FAILED:', failed.map(r => r.name).join(', '));
  process.exit(1);
}
process.exit(0);
