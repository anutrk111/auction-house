# Incident Runbook

## Backend Down

**Symptoms**: Health check fails, all API requests return errors, monitoring alerts.

**Actions**:
1. Check logs: `docker logs auction-backend --tail 200`
2. Check resource usage: `docker stats auction-backend`
3. Restart service: `docker compose restart backend`
4. If restart fails, roll back to previous image
5. Check PostgreSQL and Redis connectivity
6. Notify users via WhatsApp/email if prolonged

## Database Migration Failure

**Symptoms**: Migration script fails, error logs show constraint violations.

**Actions**:
1. DO NOT force the migration
2. Check migration logs: `pnpm --filter backend run prisma:migrate:deploy --dry-run`
3. Fix the migration script locally
4. Test on staging first
5. Apply corrected migration
6. If stuck in failed state, create a new migration to undo

## Redis Outage

**Symptoms**: Bid failures, rate limiting errors, session issues.

**Actions**:
1. Check Redis status: `docker compose exec redis redis-cli ping`
2. Check memory: `docker compose exec redis redis-cli info memory`
3. Restart Redis: `docker compose restart redis`
4. If persistent, increase memory or scale Redis cluster

## Razorpay Webhook Failure

**Symptoms**: Payments not updating, order status stuck.

**Actions**:
1. Check webhook logs in Razorpay dashboard
2. Verify `RAZORPAY_WEBHOOK_SECRET` matches dashboard
3. Check backend logs for webhook handler errors
4. Manually replay webhook from Razorpay dashboard
5. If signature mismatch, regenerate webhook secret

## Bid Locking Problem

**Symptoms**: Concurrent bids succeed when they should fail, inconsistent state.

**Actions**:
1. Check Redis lock status: `redis-cli keys "bid:lock:*"`
2. Check for stale locks older than 30 seconds
3. Clear stale locks: `redis-cli DEL "bid:lock:<auctionId>"`
4. Verify bid_ledger integrity
5. Increase Redis connection pool if needed

## WebSocket Outage

**Symptoms**: Live auction not updating, bid placements timing out.

**Actions**:
1. Check WebSocket server logs
2. Verify Redis pub/sub is working
3. Restart Socket.IO gateway
4. Check load balancer timeout settings
5. Clients should auto-reconnect (verify)

## High Fraud Alert

**Symptoms**: Multiple fraud events triggered, users falsely flagged.

**Actions**:
1. Check fraud event logs in admin dashboard
2. Verify fraud thresholds are correctly configured
3. Temporarily disable fraud detection: `export ENABLE_FRAUD_DETECTION=false`
4. Review recent deploy that may have changed thresholds
5. Re-enable after thresholds are fixed

## Data Leak Suspicion

**Symptoms**: User reports seeing other users' data, logs show unauthorized access.

**Actions**:
1. IMMEDIATELY restrict access — set maintenance mode
2. Review audit logs for the affected period
3. Check API authorization guards
4. Verify JWT secret rotation
5. Force all user sessions to re-authenticate
6. Notify security officer and legal team

## AI Outage

**Symptoms**: AI chat returns errors, valuation endpoints fail.

**Actions**:
1. Check OpenAI API status: https://status.openai.com
2. Verify `OPENAI_API_KEY` is valid and not rate-limited
3. Disable AI: `export ENABLE_AI_AGENTS=false`
4. Fallback responses will be used (configured in buyer-agent.service.ts)
5. Monitor OpenAI usage dashboard

## S3 Upload Failure

**Symptoms**: Document/media uploads fail, property images not loading.

**Actions**:
1. Check AWS S3 service health
2. Verify `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`
3. Check S3 bucket policy and permissions
4. Enable local storage fallback: `export STORAGE_PROVIDER=local`
5. Verify pre-signed URL generation if applicable
