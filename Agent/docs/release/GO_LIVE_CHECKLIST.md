# Go-Live Checklist

## Legal & Compliance
- [ ] Legal review completed
- [ ] CA review for GST/TDS completed
- [ ] DPDP Act 2023 compliance verified
- [ ] RERA compliance verified
- [ ] TDS (Section 194-IA) implemented correctly
- [ ] GST (18% on commission) implemented correctly
- [ ] PAN/KYC mandatory for transactions >₹20,000 enforced

## Security
- [ ] Security review passed
- [ ] Penetration test completed
- [ ] Secrets stored in AWS Secrets Manager (not .env)
- [ ] All endpoints authenticated and authorized
- [ ] Rate limiting configured
- [ ] DDoS protection active (Cloudflare)
- [ ] SSL/TLS verified (TLS 1.3)
- [ ] Backup encryption verified

## Infrastructure
- [ ] Production environment variables set
- [ ] Database migration applied and verified
- [ ] Backup strategy tested (restore test completed)
- [ ] Monitoring active (Sentry, CloudWatch)
- [ ] Alerting configured
- [ ] Uptime monitoring active (StatusCake/Pingdom)
- [ ] SSL certificates valid
- [ ] DNS records correct
- [ ] CDN (CloudFront) configured
- [ ] WAF configured

## Payments
- [ ] Razorpay live mode enabled
- [ ] Razorpay webhook configured
- [ ] Razorpay webhook signature verified
- [ ] RazorpayX account for payouts set up
- [ ] Test payment flow with live keys (small amount)

## Third-Party APIs
- [ ] OpenAI API key set (if AI enabled)
- [ ] Google Maps API key restricted
- [ ] WhatsApp Business API configured
- [ ] SMTP/Email provider configured
- [ ] FCM/APNS configured for mobile push

## Team Readiness
- [ ] Support team trained on platform
- [ ] Incident response runbook shared
- [ ] On-call rotation established
- [ ] Escalation paths documented
- [ ] Monitoring dashboards accessible to team
- [ ] Communication plan for outages

## Final Verification
- [ ] Smoke test passed (node scripts/smoke-test.mjs)
- [ ] All critical user flows tested manually
- [ ] Mobile apps submitted to stores (if applicable)
- [ ] Load test passed (1000 concurrent users)
- [ ] Rollback plan tested
- [ ] Maintenance mode toggle verified
