# Monitoring Plan

## Error Tracking

### Sentry
- Setup: DSN configured via `SENTRY_DSN` env var
- Capture: All backend errors, frontend exceptions
- Alerts: Notify on new error increasing by >50% in 1h
- Performance: Track API endpoint latency, DB query performance

### Dashboard
- Error rate by service
- Error rate by endpoint
- Top 10 errors by frequency
- User impact (affected users per error)

## APM / Infrastructure

### CloudWatch (or Datadog)
- CPU utilization per service
- Memory utilization per service
- Request count per endpoint
- P50/P95/P99 latency
- Error rate (5xx responses)
- Active WebSocket connections

### Alerts
| Metric | Threshold | Action |
|--------|-----------|--------|
| API P95 latency | >500ms | Slack alert |
| Error rate | >1% of requests | PagerDuty |
| DB CPU | >80% for 5min | Slack alert |
| DB connections | >80% of max | Slack alert |
| Redis memory | >80% of max | Slack alert |
| Disk usage | >80% | Slack alert |

## Uptime Monitoring

- Tool: StatusCake / Pingdom / UptimeRobot
- Check interval: 1 minute
- Endpoints: `/v1/health` (each environment)
- Locations: Mumbai, Singapore, London, Virginia
- Alert: SMS + email on consecutive failures

## Payment Monitoring

- Razorpay webhook failure rate
- Payment success rate
- Refund success rate
- TDS deduction accuracy (verify daily during first week)

## Security Monitoring

- Failed login attempts (rate limit triggers)
- Fraud event rate
- AI chat injection attempts (logged)
- Suspicious bid patterns (shill bidding alerts)
- WAF blocked requests

## Business Metrics (Dashboard)

- Active auctions
- Total bids placed
- Registered users
- KYC completion rate
- Fraud score distribution
- Revenue (platform commission)
- Dispute resolution rate

## Daily Operations

- [ ] Review error logs (Sentry)
- [ ] Check business metrics dashboard
- [ ] Review fraud alerts
- [ ] Verify backup completion
- [ ] Check SSL certificate expiry
- [ ] Review payment webhook success rate

## Weekly Operations

- [ ] Review database performance (slow queries)
- [ ] Analyze AI agent usage and costs
- [ ] Review fraud detection accuracy
- [ ] Check dependency vulnerabilities (`pnpm audit`)
- [ ] Verify monitoring alert thresholds

## Monthly Operations

- [ ] Penetration testing (if scheduled)
- [ ] Disaster recovery drill
- [ ] Dependency updates
- [ ] Security review
- [ ] Compliance review
