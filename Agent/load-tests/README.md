# Load Testing for Auction Platform

This directory contains load testing scenarios using [k6](https://k6.io) to evaluate API performance under various levels of concurrency.

## Prerequisites

### 1. Install k6
Install k6 depending on your operating system:
* **macOS** (Homebrew): `brew install k6`
* **Windows** (Chocolatey): `choco install k6`
* **Windows** (winget): `winget install k6`
* **Linux** (Debian/Ubuntu):
  ```bash
  sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5DCCF62DAE500CE
  echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
  sudo apt-get update
  sudo apt-get install k6
  ```
Alternatively, download the binaries directly from [k6.io](https://k6.io).

### 2. Run the Backend API
Make sure the NestJS backend is running locally.
```bash
# Start Docker infrastructure (PostgreSQL & Redis)
pnpm run docker:up

# Deploy and seed the database if not done
pnpm --filter backend prisma:migrate:dev
pnpm --filter backend prisma:seed

# Start the dev server
pnpm dev
```
The API should be responsive at `http://localhost:4000/v1`.

---

## Load Test Scenarios

Run scenarios from the root directory of the workspace or from this `load-tests` folder.

### 1. Smoke Test (Verify Environment)
Verifies that all basic routes function cleanly with 1 Virtual User (VU) for 30s.
```bash
k6 run load-tests/scenarios/smoke.js
```

### 2. Browse Test (Read-Heavy)
Simulates anonymous property search, listing viewing, active auctions list, and bid histories. Ramps up to 50 concurrent VUs.
```bash
k6 run load-tests/scenarios/browse.js
```

### 3. Authenticated User Flow (Write-Heavy)
Simulates registration of new accounts, logins, and fetching user profiles at a constant arrival rate of 10 registrations per second.
```bash
k6 run load-tests/scenarios/auth-flow.js
```

### 4. Live Bidding Lifecycle (Critical Path)
Registers a seller to host an active property and auction, then simulates concurrent buyers placing bids in real time. Ramps up to 30 VUs.
```bash
k6 run load-tests/scenarios/bidding.js
```

### 5. Stress Test (Peak Capacity)
Ramps up to 200 VUs on read endpoints to locate backend scaling limits and bottlenecks.
```bash
k6 run load-tests/scenarios/stress.js
```

---

## Command Options & Customization

### Override Target URL
By default, the scenarios target `http://localhost:4000/v1`. You can override this using the `BASE_URL` environment variable:
```bash
k6 run --env BASE_URL=https://staging.example.com/v1 load-tests/scenarios/browse.js
```

### Export Results as JSON
To export the complete raw test telemetry for visualization (e.g. in Grafana or custom dashboards):
```bash
k6 run --out json=results.json load-tests/scenarios/browse.js
```

## Key Metrics to Monitor
* `http_req_duration`: End-to-end request latency (p95 and p99 thresholds)
* `http_req_failed`: The error rate (must be below 1% for standard flows)
* `iterations`: Total executed script loops
* `vus`: Virtual Users count
