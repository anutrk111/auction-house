# Production Deployment

**WARNING**: This guide assumes production infrastructure (AWS ECS/K8s, RDS, ElastiCache, CloudFront). Do not use for local development.

## Pre-Deployment Approvals

- [ ] Product owner sign-off
- [ ] Security review passed
- [ ] Penetration test completed
- [ ] Legal review completed (DPDP, RERA, TDS, GST)
- [ ] Load test completed (target: 1000 concurrent users)
- [ ] Backup strategy verified

## Environment Variables

- Set all production values (see `docs/ENVIRONMENT_MAP.md`)
- Use AWS Secrets Manager for secrets
- No `.env` files in production — use orchestration secrets

## Migration Steps

```bash
# 1. Backup production database
pg_dump -U auction -h prod-db auction_platform --format=custom > pre_deploy_$(date +%Y%m%d).dump

# 2. Apply migrations
pnpm --filter backend run prisma:migrate:deploy

# 3. Verify migration
pnpm --filter backend run prisma:generate

# 4. Run ANALYZE
psql -U auction -h prod-db -d auction_platform -c "ANALYZE;"
```

## Application Deployment

### Option A: AWS ECS

```bash
# Build and push images
docker compose build
# Tag and push to ECR...
aws ecs update-service --cluster production --service backend --force-new-deployment
aws ecs update-service --cluster production --service buyer-web --force-new-deployment
aws ecs update-service --cluster production --service seller-dashboard --force-new-deployment
aws ecs update-service --cluster production --service admin-dashboard --force-new-deployment
```

### Option B: Kubernetes

```bash
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/buyer-web-deployment.yaml
kubectl apply -f k8s/seller-dashboard-deployment.yaml
kubectl apply -f k8s/admin-dashboard-deployment.yaml
kubectl rollout status deployment/backend
kubectl rollout status deployment/buyer-web
kubectl rollout status deployment/seller-dashboard
kubectl rollout status deployment/admin-dashboard
```

## CDN/WAF Steps

```bash
# Invalidate CloudFront
aws cloudfront create-invalidation --distribution-id $DISTRIBUTION_ID --paths "/*"
```

## Post-Deployment Checks

- [ ] All health endpoints return 200
- [ ] Auth flow works (register/login)
- [ ] Properties list loads
- [ ] Auctions list loads
- [ ] Payment flow initializes (test mode)
- [ ] Admin dashboard accessible
- [ ] Monitoring shows healthy metrics
- [ ] Sentry no new errors
- [ ] Logs show normal activity
