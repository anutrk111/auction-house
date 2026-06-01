# Rollback Plan

## Application Rollback

### ECS
```bash
# Redeploy previous task definition
aws ecs update-service --cluster production --service backend \
  --task-definition auction-backend:previous_version
aws ecs update-service --cluster production --service buyer-web \
  --task-definition auction-buyer-web:previous_version
```

### Kubernetes
```bash
kubectl rollout undo deployment/backend
kubectl rollout undo deployment/buyer-web
kubectl rollout undo deployment/seller-dashboard
kubectl rollout undo deployment/admin-dashboard
kubectl rollout status deployment/backend
```

## Database Rollback

**WARNING**: Database rollbacks are destructive. Prefer forward-fix when possible.

```bash
# Prisma rollback to previous migration
pnpm --filter backend run prisma:migrate:deploy --to <previous_migration_name>

# OR manually revert
psql -U auction -h prod-db -d auction_platform -f revert_migration.sql
```

### Migration Rollback Checklist
- [ ] Backup current database before rollback
- [ ] Verify rollback SQL is tested on staging
- [ ] Communicate downtime to users
- [ ] Run ANALYZE after rollback
- [ ] Verify indexes are correct

## Feature Flag Rollback

If the issue is feature-specific:
1. Set the relevant feature flag to `false`
2. Restart backend services
3. Verify the feature is disabled

```bash
export ENABLE_AI_AGENTS=false
export ENABLE_FRAUD_DETECTION=false
# Restart service...
```

## Maintenance Mode

```bash
# Enable maintenance mode
export MAINTENANCE_MODE=true
# Restart backend — all non-essential endpoints return 503

# Disable after recovery
export MAINTENANCE_MODE=false
```

## Post-Rollback Verification

- [ ] Health checks pass
- [ ] Critical user flows work
- [ ] Monitoring shows recovery
- [ ] Incident report created
- [ ] Root cause identified
