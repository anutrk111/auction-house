# Environment Variables Map

---

## Core Database & Cache

| Variable | Purpose | Used By | Local Dev Value | Production Security Notes |
|----------|---------|---------|-----------------|--------------------------|
| `DATABASE_URL` | PostgreSQL connection string | Backend, Auction Engine | `postgresql://user:pass@localhost:5432/auction_platform` | Use IAM auth or strong password; never log this; restrict access to app servers only |
| `REDIS_URL` | Redis connection string | Backend, Auction Engine | `redis://localhost:6379` | Use TLS with password; restrict to app servers via security groups |
| `REDIS_PASSWORD` | Redis auth password | Backend, Auction Engine | `redis_pass_123` | Strong random password; use AWS ElastiCache auth token |

---

## Authentication & Security

| Variable | Purpose | Used By | Local Dev Value | Production Security Notes |
|----------|---------|---------|-----------------|--------------------------|
| `JWT_SECRET` | Access token signing secret | Backend | `dev-jwt-secret-change-in-prod` | 256-bit random secret; rotate every 90 days; store in AWS Secrets Manager |
| `JWT_REFRESH_SECRET` | Refresh token signing secret | Backend | `dev-refresh-secret-change-in-prod` | 256-bit random secret; different from JWT_SECRET; rotate every 90 days |
| `JWT_EXPIRES_IN` | Access token TTL | Backend | `15m` | 15 minutes; adjust based on security needs |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | Backend | `7d` | 7 days max; implement rotation |
| `ENCRYPTION_KEY` | AES-256-GCM encryption key for sensitive data | Backend | `dev-encryption-key-32bytes!` | 256-bit key from AWS KMS; never store in code; use KMS in prod |
| `ARGON2_SECRET` | Argon2id pepper | Backend | `dev-argon2-pepper` | Additional secret for password hashing |
| `CORS_ORIGIN` | Allowed CORS origins | Backend | `http://localhost:3000,http://localhost:3001,http://localhost:3002` | Set to exact domain names in prod; no wildcards |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window in ms | Backend | `60000` | 60 seconds |
| `RATE_LIMIT_MAX` | Max requests per window | Backend | `100` | Adjust per endpoint; stricter for auth |

---

## Razorpay (Payments)

| Variable | Purpose | Used By | Local Dev Value | Production Security Notes |
|----------|---------|---------|-----------------|--------------------------|
| `RAZORPAY_KEY_ID` | Razorpay API key ID | Backend, Buyer Web, Buyer Mobile | `rzp_test_xxxxxxxxxxxx` | Use live key in prod; store in Secrets Manager |
| `RAZORPAY_KEY_SECRET` | Razorpay API secret | Backend | `rzp_test_secret_xxxxx` | Never expose to frontend; store in Secrets Manager |
| `RAZORPAY_WEBHOOK_SECRET` | Webhook signature verification | Backend | `whsec_test_xxx` | Match Razorpay dashboard webhook secret |
| `RAZORPAY_ACCOUNT_NUMBER` | RazorpayX account for payouts | Backend | `account_test_xxx` | Required for seller payouts |

---

## AWS (Infrastructure)

| Variable | Purpose | Used By | Local Dev Value | Production Security Notes |
|----------|---------|---------|-----------------|--------------------------|
| `AWS_ACCESS_KEY_ID` | AWS IAM access key | Backend, Services | `AKIAIOSFODNN7EXAMPLE` | Use IAM roles (EC2/EKS) instead of keys in prod; restrict with minimal permissions |
| `AWS_SECRET_ACCESS_KEY` | AWS IAM secret key | Backend, Services | `wJalrXUt/FEMI/K7MDENG/bPxRfiCYEXAMPLEKEY` | Never log; rotate regularly; use Secrets Manager |
| `AWS_REGION` | AWS region | Backend, Services | `ap-south-1` | Must be ap-south-1 for India data residency |
| `AWS_S3_BUCKET_NAME` | S3 bucket for uploads | Backend | `auction-platform-dev-uploads` | Enable encryption (SSE-S3 or KMS); block public access; use pre-signed URLs |
| `AWS_S3_BUCKET_DOCS` | S3 bucket for documents | Backend | `auction-platform-dev-docs` | Same security as uploads; separate bucket for audit |
| `AWS_S3_BUCKET_CERTIFICATES` | S3 bucket for certificates | Backend, Transparency | `auction-platform-dev-certs` | Enable versioning; long-term retention |
| `AWS_KMS_KEY_ID` | KMS key ID for encryption | Backend | `alias/auction-platform-dev` | Use customer-managed KMS key; restrict key usage policy |
| `CLOUDFRONT_DISTRIBUTION_ID` | CloudFront distribution | Backend | (not set in dev) | Used to invalidate cache on media updates |

---

## OpenAI (AI Agents)

| Variable | Purpose | Used By | Local Dev Value | Production Security Notes |
|----------|---------|---------|-----------------|--------------------------|
| `OPENAI_API_KEY` | OpenAI API key | Backend, AI Service | `sk-xxxxxxxxxxxxxxxx` | Store in Secrets Manager; restrict to AI service only |
| `OPENAI_MODEL` | Default model to use | Backend, AI Service | `gpt-4-turbo` | Use GPT-4 for complex tasks; monitor costs |
| `OPENAI_ORG_ID` | OpenAI organization ID | Backend, AI Service | `org-xxxxxxxxx` | Not required but recommended for billing |

---

## Google Maps & Ola Maps

| Variable | Purpose | Used By | Local Dev Value | Production Security Notes |
|----------|---------|---------|-----------------|--------------------------|
| `GOOGLE_MAPS_API_KEY` | Google Maps JavaScript/Geocoding API | Buyer Web, Buyer Mobile, Investigator Mobile | `AIzaSyxxxxxxxxxxxxxxxxxxxx` | Restrict by HTTP referrers and app bundle IDs |
| `OLA_MAPS_API_KEY` | Ola Maps API key (fallback) | Buyer Web, Buyer Mobile | `ola_test_xxxxxxxx` | Restrict by domain |
| `DEFAULT_MAPS_PROVIDER` | Which maps provider to use | All apps | `google_maps` | Options: `google_maps`, `ola_maps` |

---

## Notifications

| Variable | Purpose | Used By | Local Dev Value | Production Security Notes |
|----------|---------|---------|-----------------|--------------------------|
| `WHATSAPP_PROVIDER_KEY` | WhatsApp Business API key | Backend, Notification Service | `whatsapp_test_key_xxx` | Store in Secrets Manager |
| `WHATSAPP_PROVIDER_PHONE` | WhatsApp sender phone | Backend, Notification Service | `919876543210` | Registered WhatsApp Business number |
| `SMS_PROVIDER_KEY` | SMS gateway API key (fallback) | Backend, Notification Service | `sms_test_key_xxx` | Store in Secrets Manager |
| `SMS_PROVIDER_SENDER_ID` | SMS sender ID | Backend, Notification Service | `AUCTION` | 6-char alphanumeric approved by TRAI |
| `SMTP_HOST` | SMTP server for emails | Backend, Notification Service | `smtp.sendgrid.net` | Use SendGrid/AWS SES in prod |
| `SMTP_PORT` | SMTP port | Backend, Notification Service | `587` | 587 for TLS |
| `SMTP_USER` | SMTP username | Backend, Notification Service | `apikey` | SendGrid API key or SMTP user |
| `SMTP_PASS` | SMTP password | Backend, Notification Service | `SG.xxxxx` | Store in Secrets Manager |
| `SMTP_FROM_EMAIL` | Sender email address | Backend, Notification Service | `noreply@auctionplatform.com` | Verified sender domain |
| `FCM_SERVER_KEY` | Firebase Cloud Messaging key | Backend, Notification Service | `AAAAxxxxxxxxxxxx` | FCM push notifications for mobile |
| `APNS_CERTIFICATE` | Apple Push Notification certificate | Backend, Notification Service | (file path) | Store as base64 env var or file |

---

## Application URLs

| Variable | Purpose | Used By | Local Dev Value | Production Security Notes |
|----------|---------|---------|-----------------|--------------------------|
| `WEB_APP_URL` | Buyer website URL | Backend (emails, notifications) | `http://localhost:3000` | `https://auctionplatform.com` |
| `SELLER_APP_URL` | Seller dashboard URL | Backend | `http://localhost:3001` | `https://seller.auctionplatform.com` |
| `ADMIN_APP_URL` | Admin dashboard URL | Backend | `http://localhost:3002` | `https://admin.auctionplatform.com` |
| `API_BASE_URL` | Backend API URL | All frontends | `http://localhost:4000/v1` | `https://api.auctionplatform.com/v1` |
| `WS_BASE_URL` | WebSocket URL | Buyer Web, Buyer Mobile | `ws://localhost:4001` | `wss://api.auctionplatform.com/ws` |

---

## Search

| Variable | Purpose | Used By | Local Dev Value | Production Security Notes |
|----------|---------|---------|-----------------|--------------------------|
| `OPENSEARCH_URL` | OpenSearch/Elasticsearch URL | Backend | `http://localhost:9200` | Use AWS OpenSearch with VPC access |
| `OPENSEARCH_USERNAME` | OpenSearch auth username | Backend | `admin` | Use IAM-based auth with AWS OpenSearch |
| `OPENSEARCH_PASSWORD` | OpenSearch auth password | Backend | `pass_123` | Store in Secrets Manager |

---

## File Storage

| Variable | Purpose | Used By | Local Dev Value | Production Security Notes |
|----------|---------|---------|-----------------|--------------------------|
| `STORAGE_PROVIDER` | Storage backend | Backend | `local` | Options: `local`, `s3`, `cloudinary` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | Backend (optional) | `dcxxxxx` | Only if using Cloudinary instead of S3 |
| `CLOUDINARY_API_KEY` | Cloudinary API key | Backend (optional) | `xxxxxxxx` | Only if using Cloudinary |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | Backend (optional) | `xxxxxxxx` | Only if using Cloudinary |

---

## KYC Verification APIs

| Variable | Purpose | Used By | Local Dev Value | Production Security Notes |
|----------|---------|---------|-----------------|--------------------------|
| `NSDL_API_URL` | NSDL PAN verification API | Backend (KYC Service) | `https://nsdl-dev.example.com` | Use official NSDL partner URL in prod |
| `NSDL_API_KEY` | NSDL API key | Backend | `nsdl_test_key` | Store in Secrets Manager |
| `AADHAAR_API_URL` | Aadhaar verification API | Backend | `https://aadhaar-dev.example.com` | Use UIDAI authorized partner |
| `AADHAAR_API_KEY` | Aadhaar API key | Backend | `aadhaar_test_key` | Store in Secrets Manager; highest security |
| `DIGILOCKER_CLIENT_ID` | DigiLocker OAuth client ID | Backend | `dl_client_id` | Only if using DigiLocker |
| `DIGILOCKER_CLIENT_SECRET` | DigiLocker OAuth secret | Backend | `dl_client_secret` | Store in Secrets Manager |
| `RERA_API_BASE_URL` | RERA database API base | Backend | `https://rera-dev.example.com` | Varies by state; use mock in dev |

---

## Logging & Monitoring

| Variable | Purpose | Used By | Local Dev Value | Production Security Notes |
|----------|---------|---------|-----------------|--------------------------|
| `LOG_LEVEL` | Logging verbosity | Backend, All Services | `debug` | `info` in prod; `warn` for high-traffic |
| `SENTRY_DSN` | Error tracking DSN | Backend, All Frontends | (empty in dev) | Use Sentry; never expose in client bundle |
| `DATADOG_API_KEY` | Datadog/APM key | Backend | (empty in dev) | APM monitoring |
| `PROMETHEUS_ENABLED` | Enable Prometheus metrics | Backend | `false` | `true` in prod |

---

## Feature Flags

| Variable | Purpose | Used By | Local Dev Value | Production Security Notes |
|----------|---------|---------|-----------------|--------------------------|
| `ENABLE_AI_AGENTS` | Enable AI agent features | Backend | `true` | Toggle AI features |
| `ENABLE_FRAUD_DETECTION` | Enable fraud detection | Backend | `true` | Critical; keep enabled |
| `ENABLE_RERA_VERIFICATION` | Enable RERA verification | Backend | `true` | India-specific |
| `ENABLE_TDS_DEDUCTION` | Enable TDS on payments | Backend | `true` | India tax compliance |
| `AUTO_EXTEND_ENABLED` | Default auto-extend | Backend | `true` | Anti-sniping |
| `MAINTENANCE_MODE` | Maintenance mode flag | Backend | `false` | Emergency toggle |

---

## Testing

| Variable | Purpose | Used By | Local Dev Value | Production Security Notes |
|----------|---------|---------|-----------------|--------------------------|
| `NODE_ENV` | Node environment | All | `development` | `production` in prod; never `development` in prod |
| `TEST_DATABASE_URL` | Test database connection | Backend (tests) | `postgresql://user:pass@localhost:5432/auction_platform_test` | Separate database for tests |
| `SKIP_KYC_VERIFICATION` | Skip KYC checks in dev | Backend | `true` | `false` in prod |
| `RAZORPAY_TEST_MODE` | Use Razorpay test mode | Backend | `true` | `false` in prod |
