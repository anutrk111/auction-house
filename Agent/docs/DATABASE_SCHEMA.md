# Database Schema

**Database**: PostgreSQL 15+
**ORM**: Prisma or TypeORM
**Naming Convention**: snake_case
**Timestamps**: All tables include `created_at` and `updated_at` unless noted.
**Soft Delete**: Use `deleted_at` timestamp column where applicable.
**UUID**: All primary keys use UUID v4.

---

## Table: roles
Stores user role types.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | Primary key |
| name | VARCHAR(50) | UNIQUE, NOT NULL | Role name: buyer, seller, investigator, admin, super_admin, support |
| description | TEXT | | Description of role |
| permissions | JSONB | | Array of permission strings |

**Indexes**: `idx_roles_name` on `name`

---

## Table: users
Core user account table.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | Primary key |
| email | VARCHAR(255) | UNIQUE, NOT NULL | Email address |
| phone | VARCHAR(20) | UNIQUE, NOT NULL | Indian phone number (+91...) |
| password_hash | VARCHAR(255) | NOT NULL | Argon2id hash |
| full_name | VARCHAR(255) | NOT NULL | Full name |
| avatar_url | TEXT | | S3 URL to avatar |
| role_id | UUID | FK -> roles.id, NOT NULL | User role |
| kyc_status | VARCHAR(20) | DEFAULT 'not_submitted' | pending, verified, rejected, not_submitted |
| kyc_id | UUID | FK -> kyc_records.id | Current KYC record |
| is_active | BOOLEAN | DEFAULT true | Account active |
| is_suspended | BOOLEAN | DEFAULT false | Account suspended |
| suspension_reason | TEXT | | Reason for suspension |
| suspension_until | TIMESTAMPTZ | | Auto-unsuspend date |
| last_login_at | TIMESTAMPTZ | | Last login timestamp |
| failed_login_attempts | INTEGER | DEFAULT 0 | Failed login count |
| locked_until | TIMESTAMPTZ | | Account lockout |
| preferred_language | VARCHAR(10) | DEFAULT 'en' | en, hi |
| two_factor_enabled | BOOLEAN | DEFAULT false | 2FA enabled |
| created_at | TIMESTAMPTZ | NOT NULL | |
| updated_at | TIMESTAMPTZ | NOT NULL | |
| deleted_at | TIMESTAMPTZ | | Soft delete |

**Indexes**:
- `idx_users_email` on `email` (UNIQUE)
- `idx_users_phone` on `phone` (UNIQUE)
- `idx_users_role_id` on `role_id`
- `idx_users_kyc_status` on `kyc_status`
- `idx_users_is_active` on `is_active`

---

## Table: user_sessions
Manage user sessions and refresh tokens.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id, NOT NULL | |
| refresh_token_hash | VARCHAR(255) | NOT NULL | SHA-256 hash of refresh token |
| device_info | JSONB | | Device fingerprint, user agent |
| ip_address | INET | | Client IP |
| platform | VARCHAR(50) | | web, ios, android |
| push_token | TEXT | | FCM/APNS token |
| is_active | BOOLEAN | DEFAULT true | |
| last_used_at | TIMESTAMPTZ | | |
| expires_at | TIMESTAMPTZ | NOT NULL | Token expiry |
| created_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_user_sessions_user_id` on `user_id`
- `idx_user_sessions_refresh_token` on `refresh_token_hash`

---

## Table: biometric_credentials
Stores WebAuthn / platform biometric credentials for passwordless authentication.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id, NOT NULL | |
| credential_id | VARCHAR(255) | UNIQUE, NOT NULL | WebAuthn credential ID (base64url) |
| public_key | TEXT | NOT NULL | COSE-format public key |
| device_id | VARCHAR(255) | | Device identifier |
| device_name | VARCHAR(255) | | e.g., "iPhone 15", "Pixel 8" |
| platform | VARCHAR(50) | | ios, android, windows, macos |
| sign_count | BIGINT | DEFAULT 0 | WebAuthn signature counter |
| is_active | BOOLEAN | DEFAULT true | |
| created_at | TIMESTAMPTZ | | |
| revoked_at | TIMESTAMPTZ | | If deactivated |

**Indexes**:
- `idx_biometric_user_id` on `user_id`
- `idx_biometric_credential_id` on `credential_id` (UNIQUE)

---

## Table: otp_codes
One-time passwords for phone verification, login, and KYC.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id | Null for pre-registration OTPs |
| phone | VARCHAR(20) | NOT NULL | Phone number OTP was sent to |
| otp_hash | VARCHAR(64) | NOT NULL | SHA-256 hash of OTP value (never store plain OTP) |
| purpose | VARCHAR(30) | NOT NULL | login, kyc, password_reset, phone_verify |
| attempts | INTEGER | DEFAULT 0 | Failed verification attempts |
| max_attempts | INTEGER | DEFAULT 5 | |
| expires_at | TIMESTAMPTZ | NOT NULL | |
| verified_at | TIMESTAMPTZ | | When successfully verified |
| created_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_otp_codes_phone_purpose` on `phone`, `purpose`
- `idx_otp_codes_created_at` on `created_at`

---

## Table: password_reset_tokens
Tokens for password reset flow.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id, NOT NULL | |
| token_hash | VARCHAR(64) | NOT NULL | SHA-256 hash of reset token |
| expires_at | TIMESTAMPTZ | NOT NULL | |
| used_at | TIMESTAMPTZ | | When token was consumed |
| created_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_password_reset_user_id` on `user_id`
- `idx_password_reset_token` on `token_hash`

---

## Table: buyers
Buyer-specific profile data.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id, UNIQUE, NOT NULL | |
| bid_count | INTEGER | DEFAULT 0 | Total bids placed |
| won_count | INTEGER | DEFAULT 0 | Auctions won |
| total_spent | DECIMAL(15,2) | DEFAULT 0 | Total amount spent |
| max_budget | DECIMAL(15,2) | | User-set budget limit |
| preferred_property_types | JSONB | | ["apartment","villa"] |
| preferred_cities | JSONB | | ["mumbai","pune"] |
| is_verified_buyer | BOOLEAN | DEFAULT false | Verified buyer badge |

**Indexes**: `idx_buyers_user_id` on `user_id` (UNIQUE)

---

## Table: sellers
Seller-specific profile data.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id, UNIQUE, NOT NULL | |
| listed_count | INTEGER | DEFAULT 0 | Properties listed |
| sold_count | INTEGER | DEFAULT 0 | Properties sold |
| total_earned | DECIMAL(15,2) | DEFAULT 0 | Total payout received |
| company_name | VARCHAR(255) | | Builder/company name |
| gst_number | VARCHAR(20) | | GST registration |
| is_verified_seller | BOOLEAN | DEFAULT false | Verification badge |
| payout_preference | VARCHAR(50) | | bank_account, upi |

**Indexes**: `idx_sellers_user_id` on `user_id` (UNIQUE)

---

## Table: investigators
Investigator-specific profile data.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id, UNIQUE, NOT NULL | |
| is_available | BOOLEAN | DEFAULT true | Available for assignments |
| total_assignments | INTEGER | DEFAULT 0 | |
| completed_assignments | INTEGER | DEFAULT 0 | |
| rating | DECIMAL(2,1) | DEFAULT 0.0 | Rating out of 5 |
| serviceable_cities | JSONB | | Cities investigator covers |
| payout_per_visit | DECIMAL(10,2) | | Amount per verification |
| bank_details | JSONB | | Bank account for payouts |
| id_proof_urls | JSONB | | Aadhaar/PAN document URLs |

**Indexes**: `idx_investigators_user_id` on `user_id` (UNIQUE)

---

## Table: admins
Admin-specific profile data.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id, UNIQUE, NOT NULL | |
| department | VARCHAR(100) | | verification, support, operations |
| access_level | VARCHAR(20) | DEFAULT 'admin' | admin, super_admin |
| last_active_at | TIMESTAMPTZ | | |

**Indexes**: `idx_admins_user_id` on `user_id` (UNIQUE)

---

## Table: properties
Core property listing table.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| seller_id | UUID | FK -> sellers.id, NOT NULL | |
| title | VARCHAR(255) | NOT NULL | Property title |
| description | TEXT | | Detailed description |
| price | DECIMAL(15,2) | NOT NULL | Price/Reserve price |
| reserve_price | DECIMAL(15,2) | NOT NULL | Minimum auction price |
| type | VARCHAR(50) | NOT NULL | apartment, villa, land, commercial, industrial |
| status | VARCHAR(30) | DEFAULT 'draft' | draft, pending_verification, verified, upcoming, active, sold, cancelled |
| address | TEXT | NOT NULL | Full address |
| city | VARCHAR(100) | NOT NULL | |
| state | VARCHAR(100) | NOT NULL | |
| pincode | VARCHAR(10) | | |
| latitude | DECIMAL(10,7) | | GPS latitude |
| longitude | DECIMAL(10,7) | | GPS longitude |
| area_sqft | DECIMAL(12,2) | | Total area |
| bedrooms | INTEGER | | Number of bedrooms |
| bathrooms | INTEGER | | Number of bathrooms |
| floors | INTEGER | | Total floors |
| built_year | INTEGER | | Year built |
| features | JSONB | | ["gym","pool","parking"] |
| rera_number | VARCHAR(50) | | RERA registration |
| rera_id | UUID | FK -> rera_records.id | Verified RERA record |
| has_verification_badge | BOOLEAN | DEFAULT false | |
| verification_id | UUID | FK -> property_verifications.id | Latest verification |
| is_featured | BOOLEAN | DEFAULT false | Featured listing |
| view_count | INTEGER | DEFAULT 0 | |
| created_at | TIMESTAMPTZ | | |
| updated_at | TIMESTAMPTZ | | |
| deleted_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_properties_seller_id` on `seller_id`
- `idx_properties_status` on `status`
- `idx_properties_city_state` on `city`, `state`
- `idx_properties_type` on `type`
- `idx_properties_price` on `price`
- `idx_properties_rera_number` on `rera_number`
- `idx_properties_created_at` on `created_at`
- `idx_properties_search` GIN index on `features`, `title` (using pg_trgm/OpenSearch)

---

## Table: property_documents
Property legal documents.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| property_id | UUID | FK -> properties.id, NOT NULL | |
| type | VARCHAR(50) | NOT NULL | title_deed, tax_receipt, encumbrance, rera_certificate, other |
| url | TEXT | NOT NULL | S3 URL |
| original_filename | VARCHAR(255) | | |
| file_size_bytes | BIGINT | | |
| mime_type | VARCHAR(100) | | |
| is_verified | BOOLEAN | DEFAULT false | Admin verified |
| verified_by | UUID | FK -> admins.id | Admin who verified |
| verified_at | TIMESTAMPTZ | | |
| uploaded_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_property_docs_property_id` on `property_id`
- `idx_property_docs_type` on `type`

---

## Table: property_media
Property images, videos, 360° tours.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| property_id | UUID | FK -> properties.id, NOT NULL | |
| type | VARCHAR(20) | NOT NULL | image, video, tour_360 |
| url | TEXT | NOT NULL | S3 URL |
| thumbnail_url | TEXT | | Thumbnail for videos |
| width | INTEGER | | Image/video width |
| height | INTEGER | | Image/video height |
| file_size_bytes | BIGINT | | |
| is_primary | BOOLEAN | DEFAULT false | Primary display image |
| gps_locked | BOOLEAN | DEFAULT false | GPS-tagged by investigator |
| latitude | DECIMAL(10,7) | | Capture latitude |
| longitude | DECIMAL(10,7) | | Capture longitude |
| captured_at | TIMESTAMPTZ | | When media was captured |
| uploaded_by | UUID | FK -> users.id | Who uploaded |
| upload_source | VARCHAR(20) | | seller, investigator |
| created_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_property_media_property_id` on `property_id`
- `idx_property_media_type` on `type`
- `idx_property_media_primary` on `is_primary` WHERE `is_primary = true`

---

## Table: property_verifications
Investigator verification records. Supports multiple verification rounds per property.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| property_id | UUID | FK -> properties.id, NOT NULL | Allows re-verification history |
| investigator_id | UUID | FK -> investigators.id, NOT NULL | |
| assignment_id | UUID | FK -> investigator_assignments.id | |
| visit_id | UUID | FK -> investigator_visits.id | |
| verification_version | INTEGER | DEFAULT 1 | Incremented on re-verification |
| is_latest | BOOLEAN | DEFAULT true | Whether this is the current active verification |
| status | VARCHAR(30) | DEFAULT 'pending' | pending, in_progress, verified, rejected |
| property_condition | VARCHAR(20) | | good, fair, poor |
| occupancy_status | VARCHAR(20) | | vacant, occupied |
| verification_notes | TEXT | | Investigator notes |
| is_verified | BOOLEAN | DEFAULT false | |
| admin_approved | BOOLEAN | | Admin final approval |
| approved_by | UUID | FK -> admins.id | |
| approved_at | TIMESTAMPTZ | | |
| created_at | TIMESTAMPTZ | | |
| updated_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_property_verifications_property_id` on `property_id`
- `idx_property_verifications_latest` on `property_id`, `is_latest` WHERE `is_latest = true`
- `idx_property_verifications_status` on `status`

---

## Table: rera_records
RERA registration verification data.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| rera_number | VARCHAR(50) | UNIQUE, NOT NULL | RERA registration number |
| property_id | UUID | FK -> properties.id | |
| state | VARCHAR(50) | NOT NULL | Maharashtra, Karnataka, etc. |
| project_name | VARCHAR(255) | | From RERA database |
| promoter_name | VARCHAR(255) | | Builder name |
| status | VARCHAR(30) | | registered, completed, cancelled |
| registration_date | DATE | | |
| expiry_date | DATE | | |
| address | TEXT | | |
| is_verified | BOOLEAN | DEFAULT false | |
| verified_at | TIMESTAMPTZ | | |
| verification_source | VARCHAR(50) | | api_manual, auto |
| created_at | TIMESTAMPTZ | | |
| updated_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_rera_records_number` on `rera_number` (UNIQUE)
- `idx_rera_records_property_id` on `property_id`

---

## Table: auctions
Auction events for properties.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| property_id | UUID | FK -> properties.id, NOT NULL | Allows multiple historical auctions per property |
| seller_id | UUID | FK -> sellers.id, NOT NULL | |
| status | VARCHAR(20) | DEFAULT 'draft' | draft, scheduled, active, paused, ended, cancelled |
| start_time | TIMESTAMPTZ | NOT NULL | |
| end_time | TIMESTAMPTZ | NOT NULL | |
| actual_end_time | TIMESTAMPTZ | | When auction actually ended |
| reserve_price | DECIMAL(15,2) | NOT NULL | |
| min_bid_increment | DECIMAL(15,2) | DEFAULT 100000 | Minimum bid increment |
| deposit_amount | DECIMAL(15,2) | | Required deposit to participate |
| current_highest_bid | DECIMAL(15,2) | | Current highest bid amount |
| current_highest_bidder_id | UUID | FK -> buyers.id | Current highest bidder |
| total_bids | INTEGER | DEFAULT 0 | |
| winner_id | UUID | FK -> buyers.id | Winning buyer |
| winning_bid_id | UUID | FK -> bids.id | Winning bid |
| winning_bid_amount | DECIMAL(15,2) | | |
| auto_extend_enabled | BOOLEAN | DEFAULT true | Anti-sniping |
| auto_extend_duration | INTEGER | DEFAULT 300 | Seconds to extend |
| max_auto_extensions | INTEGER | DEFAULT 5 | |
| extension_count | INTEGER | DEFAULT 0 | Current extension count |
| terms_and_conditions | TEXT | | |
| certificate_id | UUID | FK -> auction_certificates.id | |
| cancelled_by | UUID | FK -> users.id | |
| cancellation_reason | TEXT | | |
| created_at | TIMESTAMPTZ | | |
| updated_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_auctions_property_id` on `property_id` (non-unique — allows historical auctions)
- `idx_auctions_property_active` partial UNIQUE on `property_id` WHERE `status IN ('draft', 'scheduled', 'active', 'paused')` — only one live auction per property
- `idx_auctions_status` on `status`
- `idx_auctions_start_time` on `start_time`
- `idx_auctions_end_time` on `end_time`
- `idx_auctions_current_highest_bidder` on `current_highest_bidder_id`
- `idx_auctions_seller_id` on `seller_id`
- `idx_auctions_winner_id` on `winner_id`

---

## Table: bids
Individual bid records.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| auction_id | UUID | FK -> auctions.id, NOT NULL | |
| buyer_id | UUID | FK -> buyers.id, NOT NULL | |
| amount | DECIMAL(15,2) | NOT NULL | Bid amount in INR |
| status | VARCHAR(20) | DEFAULT 'active' | active, outbid, winning, won, lost |
| position | INTEGER | | Bid position at time of placement |
| previous_highest_bid | DECIMAL(15,2) | | Previous highest before this bid |
| is_auto_bid | BOOLEAN | DEFAULT false | Was this an auto-bid? |
| auto_bid_max | DECIMAL(15,2) | | Max auto-bid limit |
| ip_address | INET | | IP of bidder |
| device_fingerprint | TEXT | | Device fingerprint |
| fraud_score | INTEGER | | Fraud score at time of bid |
| is_flagged | BOOLEAN | DEFAULT false | Flagged by fraud system |
| created_at | TIMESTAMPTZ | NOT NULL | |

**Indexes**:
- `idx_bids_auction_id` on `auction_id`
- `idx_bids_buyer_id` on `buyer_id`
- `idx_bids_amount` on `amount`
- `idx_bids_status` on `status`
- `idx_bids_created_at` on `created_at`
- `idx_bids_auction_amount` on `auction_id`, `amount DESC`

---

## Table: bid_ledger
Immutable hash-chain ledger for bids. Provides tamper-proof audit trail.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| auction_id | UUID | FK -> auctions.id, NOT NULL | |
| bid_id | UUID | FK -> bids.id, UNIQUE, NOT NULL | |
| sequence_number | BIGINT | NOT NULL | Sequential number per auction |
| previous_hash | VARCHAR(64) | NOT NULL | SHA-256 of previous ledger entry |
| current_hash | VARCHAR(64) | UNIQUE, NOT NULL | SHA-256(current entry) |
| data_json | JSONB | NOT NULL | {bid_id, buyer_id, amount, timestamp} |
| nonce | VARCHAR(64) | | For hash computation |
| created_at | TIMESTAMPTZ | NOT NULL | |

**Hash Chain Logic**:
```
hash_0 = SHA256("genesis" + auction_id + nonce)
hash_n = SHA256(previous_hash + sequence_number + data_json + nonce)
```

**Indexes**:
- `idx_bid_ledger_auction_id` on `auction_id`, `sequence_number`
- `idx_bid_ledger_bid_id` on `bid_id` (UNIQUE)
- `idx_bid_ledger_current_hash` on `current_hash` (UNIQUE)

---

## Table: auction_certificates
Verifiable auction completion certificates.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| auction_id | UUID | FK -> auctions.id, UNIQUE, NOT NULL | |
| certificate_number | VARCHAR(50) | UNIQUE, NOT NULL | Human-readable number (AC-2024-00001) |
| property_title | VARCHAR(255) | NOT NULL | |
| final_price | DECIMAL(15,2) | NOT NULL | |
| winner_label | VARCHAR(100) | | Anonymized or full name |
| winner_id | UUID | FK -> buyers.id | |
| seller_label | VARCHAR(100) | | |
| seller_id | UUID | FK -> sellers.id | |
| certificate_hash | VARCHAR(64) | UNIQUE, NOT NULL | SHA-256 of certificate data |
| qr_code_url | TEXT | | URL to QR code image |
| is_public | BOOLEAN | DEFAULT true | Visible in transparency portal |
| issued_at | TIMESTAMPTZ | NOT NULL | |
| created_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_certificates_auction_id` on `auction_id` (UNIQUE)
- `idx_certificates_number` on `certificate_number` (UNIQUE)
- `idx_certificates_hash` on `certificate_hash` (UNIQUE)

---

## Table: payments
All payment transactions.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id, NOT NULL | |
| auction_id | UUID | FK -> auctions.id | |
| type | VARCHAR(30) | NOT NULL | deposit, full_payment, payout, refund, commission |
| amount | DECIMAL(15,2) | NOT NULL | Amount in INR |
| currency | VARCHAR(3) | DEFAULT 'INR' | |
| status | VARCHAR(20) | NOT NULL | pending, created, captured, failed, refunded, partially_refunded |
| razorpay_order_id | VARCHAR(100) | | Razorpay order ID |
| razorpay_payment_id | VARCHAR(100) | | Razorpay payment ID |
| razorpay_signature | VARCHAR(255) | | Payment signature |
| gateway_response | JSONB | | Full Razorpay response |
| tds_deducted | DECIMAL(15,2) | DEFAULT 0 | TDS amount |
| gst_amount | DECIMAL(15,2) | DEFAULT 0 | GST on commission |
| platform_fee | DECIMAL(15,2) | DEFAULT 0 | Platform commission |
| net_amount | DECIMAL(15,2) | | Amount after deductions |
| settlement_amount | DECIMAL(15,2) | | Amount actually settled |
| settlement_date | DATE | | Expected settlement date |
| failure_reason | TEXT | | |
| refund_reason | TEXT | | |
| invoice_url | TEXT | | GST invoice S3 URL |
| created_at | TIMESTAMPTZ | | |
| updated_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_payments_user_id` on `user_id`
- `idx_payments_auction_id` on `auction_id`
- `idx_payments_type` on `type`
- `idx_payments_status` on `status`
- `idx_payments_razorpay_order` on `razorpay_order_id`
- `idx_payments_razorpay_payment` on `razorpay_payment_id`

---

## Table: deposits
Buyer deposit records for auction participation.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| buyer_id | UUID | FK -> buyers.id, NOT NULL | |
| auction_id | UUID | FK -> auctions.id, NOT NULL | |
| payment_id | UUID | FK -> payments.id, NOT NULL | |
| amount | DECIMAL(15,2) | NOT NULL | |
| status | VARCHAR(20) | DEFAULT 'held' | held, released, refunded, forfeited (not escrow — deposit holding / settlement pending until licensed escrow partner is integrated) |
| refunded_at | TIMESTAMPTZ | | |
| created_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_deposits_buyer_auction` on `buyer_id`, `auction_id` (UNIQUE)
- `idx_deposits_status` on `status`

---

## Table: refunds
Refund records for deposits and payments.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| payment_id | UUID | FK -> payments.id, NOT NULL | |
| user_id | UUID | FK -> users.id, NOT NULL | |
| amount | DECIMAL(15,2) | NOT NULL | |
| reason | TEXT | NOT NULL | |
| razorpay_refund_id | VARCHAR(100) | | Razorpay refund ID |
| status | VARCHAR(20) | DEFAULT 'pending' | pending, processing, completed, failed |
| failure_reason | TEXT | | |
| processed_by | UUID | FK -> admins.id | |
| processed_at | TIMESTAMPTZ | | |
| created_at | TIMESTAMPTZ | | |
| updated_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_refunds_payment_id` on `payment_id`
- `idx_refunds_user_id` on `user_id`

---

## Table: kyc_records
Know Your Customer verification records.
**PRIVACY NOTICE**: Raw PAN and Aadhaar numbers are NEVER stored in plain text. Only encrypted ciphertext, a one-way hash for deduplication, and the last 4 characters for UI masking are persisted. Admin UI MUST display only masked values (e.g., `XXXXXX1234`).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id, NOT NULL | |
| full_name | VARCHAR(255) | NOT NULL | As per documents |
| pan_encrypted | TEXT | | AES-256-GCM encrypted PAN |
| pan_hash | VARCHAR(64) | | SHA-256 hash for uniqueness check |
| pan_last4 | VARCHAR(4) | | Last 4 digits for UI masking |
| aadhaar_encrypted | TEXT | | AES-256-GCM encrypted Aadhaar |
| aadhaar_hash | VARCHAR(64) | | SHA-256 hash for uniqueness check |
| aadhaar_last4 | VARCHAR(4) | | Last 4 digits for UI masking |
| pan_verified | BOOLEAN | DEFAULT false | |
| aadhaar_verified | BOOLEAN | DEFAULT false | |
| pan_verification_data | JSONB | | NSDL API response (no plain PAN) |
| aadhaar_verification_data | JSONB | | Aadhaar/DigiLocker response (no plain Aadhaar) |
| pan_document_url | TEXT | | PAN card image S3 |
| aadhaar_front_url | TEXT | | Aadhaar front S3 |
| aadhaar_back_url | TEXT | | Aadhaar back S3 |
| address_proof_url | TEXT | | Address proof S3 |
| status | VARCHAR(20) | DEFAULT 'pending' | pending, verified, rejected |
| rejection_reason | TEXT | | |
| verified_by | UUID | FK -> admins.id | |
| verified_at | TIMESTAMPTZ | | |
| consent_dpdp | BOOLEAN | DEFAULT false | DPDP consent given |
| consent_recorded_at | TIMESTAMPTZ | | |
| submitted_at | TIMESTAMPTZ | NOT NULL | |
| updated_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_kyc_records_user_id` on `user_id` (UNIQUE)
- `idx_kyc_records_status` on `status`
- `idx_kyc_records_pan_hash` on `pan_hash` (UNIQUE, where not null)
- `idx_kyc_records_aadhaar_hash` on `aadhaar_hash` (UNIQUE, where not null)

---

## Table: consent_records
DPDP compliance consent logs.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id, NOT NULL | |
| consent_type | VARCHAR(50) | NOT NULL | kyc_storage, data_processing, marketing, gps_tracking |
| granted | BOOLEAN | NOT NULL | |
| ip_address | INET | | |
| user_agent | TEXT | | |
| granted_at | TIMESTAMPTZ | | |
| revoked_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_consent_records_user_id` on `user_id`
- `idx_consent_records_type` on `consent_type`

---

## Table: notifications
User notification records.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id, NOT NULL | |
| type | VARCHAR(50) | NOT NULL | bid_update, auction_start, auction_end, outbid, won, payment, kyc, dispute_update, system |
| title | VARCHAR(255) | NOT NULL | |
| body | TEXT | | |
| data | JSONB | | Payload (auctionId, disputeId, etc.) |
| channel | VARCHAR(20) | | in_app, email, sms, push, whatsapp |
| is_read | BOOLEAN | DEFAULT false | |
| read_at | TIMESTAMPTZ | | |
| sent_via | JSONB | | Channels actually sent through |
| delivery_status | VARCHAR(20) | DEFAULT 'pending' | pending, sent, delivered, failed |
| created_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_notifications_user_id` on `user_id`
- `idx_notifications_user_read` on `user_id`, `is_read`
- `idx_notifications_type` on `type`
- `idx_notifications_created_at` on `created_at`

---

## Table: watchlists
Buyer watchlists for properties/auctions.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| buyer_id | UUID | FK -> buyers.id, NOT NULL | |
| property_id | UUID | FK -> properties.id | |
| auction_id | UUID | FK -> auctions.id | |
| notify_on_bid | BOOLEAN | DEFAULT true | |
| notify_on_price_drop | BOOLEAN | DEFAULT true | |
| created_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_watchlists_buyer_id` on `buyer_id`
- `idx_watchlists_property_id` on `property_id`
- UNIQUE constraint on `(buyer_id, property_id)` where property_id not null

---

## Table: fraud_scores
User fraud risk scores.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id, UNIQUE, NOT NULL | |
| overall_score | INTEGER | DEFAULT 0 | 0-100 risk score |
| risk_level | VARCHAR(20) | DEFAULT 'low' | low, medium, high, critical |
| factors | JSONB | | Array of score factors |
| device_count | INTEGER | DEFAULT 0 | Unique devices used |
| ip_count | INTEGER | DEFAULT 0 | Unique IPs used |
| bid_velocity | INTEGER | DEFAULT 0 | Bids per minute average |
| kyc_confidence | INTEGER | DEFAULT 100 | KYC verification confidence |
| last_evaluated_at | TIMESTAMPTZ | | Last evaluation |
| next_evaluation_at | TIMESTAMPTZ | | Next scheduled evaluation |
| created_at | TIMESTAMPTZ | | |
| updated_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_fraud_scores_user_id` on `user_id` (UNIQUE)
- `idx_fraud_scores_risk_level` on `risk_level`

---

## Table: fraud_events
Individual fraud detection events.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id, NOT NULL | |
| event_type | VARCHAR(50) | NOT NULL | kyc_mismatch, suspicious_bid, multiple_accounts, unusual_payment, ip_anomaly, device_anomaly, rapid_bidding |
| severity | VARCHAR(20) | NOT NULL | low, medium, high, critical |
| score_impact | INTEGER | DEFAULT 0 | Points added to risk score |
| details | JSONB | | Event-specific data |
| source | VARCHAR(30) | NOT NULL | system, admin, automated, model |
| status | VARCHAR(20) | DEFAULT 'flagged' | flagged, investigating, resolved, dismissed |
| resolved_by | UUID | FK -> admins.id | |
| resolution_action | VARCHAR(50) | | dismissed, user_suspended, escalated |
| resolution_notes | TEXT | | |
| created_at | TIMESTAMPTZ | | |
| resolved_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_fraud_events_user_id` on `user_id`
- `idx_fraud_events_severity` on `severity`
- `idx_fraud_events_status` on `status`
- `idx_fraud_events_type` on `event_type`
- `idx_fraud_events_created_at` on `created_at`

---

## Table: ai_agent_logs
Logs for AI agent actions.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| agent_type | VARCHAR(50) | NOT NULL | valuation, bid_strategy, listing_optimization, chatbot, document_analysis |
| user_id | UUID | FK -> users.id | User who triggered the action |
| session_id | VARCHAR(100) | | Chat session ID |
| request_data | JSONB | NOT NULL | Input to the AI |
| response_data | JSONB | | Output from the AI |
| model_used | VARCHAR(100) | | OpenAI model (gpt-4, etc.) |
| tokens_used | INTEGER | | Token count |
| latency_ms | INTEGER | | Response time |
| confidence_score | DECIMAL(3,2) | | AI confidence |
| was_helpful | BOOLEAN | | User feedback |
| user_feedback | TEXT | | |
| created_at | TIMESTAMPTZ | NOT NULL | |

**Indexes**:
- `idx_ai_logs_agent_type` on `agent_type`
- `idx_ai_logs_user_id` on `user_id`
- `idx_ai_logs_created_at` on `created_at`

---

## Table: investigator_assignments
Work assignments for investigators.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| property_id | UUID | FK -> properties.id, NOT NULL | |
| investigator_id | UUID | FK -> investigators.id, NOT NULL | |
| status | VARCHAR(20) | DEFAULT 'pending' | pending, accepted, in_progress, completed, cancelled |
| deadline | TIMESTAMPTZ | | |
| payout_amount | DECIMAL(10,2) | | |
| assigned_by | UUID | FK -> admins.id | |
| assigned_at | TIMESTAMPTZ | | |
| accepted_at | TIMESTAMPTZ | | |
| completed_at | TIMESTAMPTZ | | |
| notes | TEXT | | Admin notes |
| created_at | TIMESTAMPTZ | | |
| updated_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_inv_assignments_investigator_id` on `investigator_id`
- `idx_inv_assignments_property_id` on `property_id`
- `idx_inv_assignments_status` on `status`

---

## Table: investigator_visits
GPS-tagged property visits by investigators.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| assignment_id | UUID | FK -> investigator_assignments.id, NOT NULL | |
| investigator_id | UUID | FK -> investigators.id, NOT NULL | |
| status | VARCHAR(20) | DEFAULT 'in_progress' | in_progress, submitted, approved, rejected |
| start_latitude | DECIMAL(10,7) | | GPS at start |
| start_longitude | DECIMAL(10,7) | | GPS at start |
| end_latitude | DECIMAL(10,7) | | GPS at end |
| end_longitude | DECIMAL(10,7) | | GPS at end |
| start_time | TIMESTAMPTZ | | |
| end_time | TIMESTAMPTZ | | |
| property_condition | VARCHAR(20) | | good, fair, poor |
| occupancy_status | VARCHAR(20) | | vacant, occupied |
| verification_notes | TEXT | | |
| is_verified | BOOLEAN | DEFAULT false | |
| admin_approved | BOOLEAN | | |
| approved_by | UUID | FK -> admins.id | |
| approved_at | TIMESTAMPTZ | | |
| created_at | TIMESTAMPTZ | | |
| updated_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_inv_visits_assignment_id` on `assignment_id`
- `idx_inv_visits_investigator_id` on `investigator_id`
- `idx_inv_visits_status` on `status`

---

## Table: gps_locked_media
GPS-tagged media captured by investigators (tamper-proof).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| visit_id | UUID | FK -> investigator_visits.id, NOT NULL | |
| property_id | UUID | FK -> properties.id, NOT NULL | |
| type | VARCHAR(20) | NOT NULL | photo_360, photo_regular, video |
| url | TEXT | NOT NULL | S3 URL |
| thumbnail_url | TEXT | | |
| latitude | DECIMAL(10,7) | NOT NULL | Capture GPS |
| longitude | DECIMAL(10,7) | NOT NULL | Capture GPS |
| captured_at | TIMESTAMPTZ | NOT NULL | |
| file_hash | VARCHAR(64) | NOT NULL | SHA-256 of file content |
| file_size_bytes | BIGINT | | |
| mime_type | VARCHAR(100) | | |
| gps_accuracy_meters | DECIMAL(10,2) | | GPS accuracy |
| device_info | JSONB | | Device details |
| created_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_gps_media_visit_id` on `visit_id`
- `idx_gps_media_property_id` on `property_id`
- `idx_gps_media_type` on `type`
- `idx_gps_media_hash` on `file_hash`

---

## Table: disputes
Dispute records.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| ticket_number | VARCHAR(30) | UNIQUE, NOT NULL | Human-readable (DSP-2024-00001) |
| type | VARCHAR(50) | NOT NULL | property_mismatch, payment_issue, auction_irregularity, fraud, other |
| status | VARCHAR(20) | DEFAULT 'open' | open, investigation, resolved, closed |
| raised_by | UUID | FK -> users.id, NOT NULL | |
| against_user_id | UUID | FK -> users.id | Other party in dispute |
| auction_id | UUID | FK -> auctions.id | |
| description | TEXT | NOT NULL | |
| evidence_urls | JSONB | | Array of S3 URLs |
| requested_resolution | VARCHAR(50) | | refund, cancellation, investigation |
| assigned_to | UUID | FK -> admins.id | Assigned admin |
| resolution_outcome | VARCHAR(50) | | refund_issued, cancelled, dismissal |
| resolution_notes | TEXT | | |
| resolved_at | TIMESTAMPTZ | | |
| closed_at | TIMESTAMPTZ | | |
| created_at | TIMESTAMPTZ | | |
| updated_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_disputes_ticket_number` on `ticket_number` (UNIQUE)
- `idx_disputes_status` on `status`
- `idx_disputes_raised_by` on `raised_by`
- `idx_disputes_assigned_to` on `assigned_to`

---

## Table: dispute_messages
Messages within dispute threads.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| dispute_id | UUID | FK -> disputes.id, NOT NULL | |
| sender_id | UUID | FK -> users.id, NOT NULL | |
| content | TEXT | NOT NULL | |
| attachments | JSONB | | Array of S3 URLs |
| created_at | TIMESTAMPTZ | | |

**Indexes**:
- `idx_dispute_messages_dispute_id` on `dispute_id`
- `idx_dispute_messages_sender_id` on `sender_id`

---

## Table: analytics_events
Raw analytics events.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| user_id | UUID | FK -> users.id | Nullable for anonymous events |
| event_type | VARCHAR(100) | NOT NULL | page_view, bid_placed, auction_viewed, search_performed, payment_initiated, login, register, et al. |
| properties | JSONB | | Event-specific properties |
| ip_address | INET | | |
| user_agent | TEXT | | |
| session_id | VARCHAR(100) | | |
| page_url | TEXT | | |
| referrer | TEXT | | |
| timestamp | TIMESTAMPTZ | NOT NULL | |

**Indexes**:
- `idx_analytics_events_type` on `event_type`
- `idx_analytics_events_user_id` on `user_id`
- `idx_analytics_events_timestamp` on `timestamp`
- `idx_analytics_events_date` on `(DATE(timestamp))`

---

## Table: audit_logs
Comprehensive audit trail for all critical actions.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| entity_type | VARCHAR(50) | NOT NULL | users, properties, auctions, bids, payments, kyc, disputes, etc. |
| entity_id | UUID | NOT NULL | ID of the affected entity |
| action | VARCHAR(50) | NOT NULL | create, update, delete, verify, approve, reject, suspend, refund, etc. |
| changes | JSONB | | { "field": { "old": "value", "new": "value" } } |
| performed_by | UUID | FK -> users.id | User who performed action |
| performance_ip | INET | | |
| user_agent | TEXT | | |
| notes | TEXT | | |
| created_at | TIMESTAMPTZ | NOT NULL | |

**Indexes**:
- `idx_audit_logs_entity_type_entity_id` on `entity_type`, `entity_id`
- `idx_audit_logs_action` on `action`
- `idx_audit_logs_performed_by` on `performed_by`
- `idx_audit_logs_created_at` on `created_at`

---

## Table: system_config
System-wide configuration key-value store.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | |
| config_key | VARCHAR(100) | UNIQUE, NOT NULL | e.g., platform_fee_percent |
| config_value | JSONB | NOT NULL | Value (can be number, string, object) |
| description | TEXT | | |
| is_public | BOOLEAN | DEFAULT false | Visible to non-admin? |
| updated_by | UUID | FK -> admins.id | |
| created_at | TIMESTAMPTZ | | |
| updated_at | TIMESTAMPTZ | | |

**Indexes**: `idx_system_config_key` on `config_key` (UNIQUE)

---

## Entity Relationship Summary

```
users 1---1 buyers
users 1---1 sellers
users 1---1 investigators
users 1---1 admins
users 1---* user_sessions
users 1---* biometric_credentials
users 1---* otp_codes
users 1---* password_reset_tokens
users 1---* kyc_records
users 1---* consent_records
users 1---* notifications
users 1---* payments
users 1---* disputes (raised_by)
users 1---* fraud_scores
users 1---* fraud_events
users 1---* ai_agent_logs
users 1---* audit_logs
users 1---* analytics_events

roles 1---* users

sellers 1---* properties
sellers 1---* auctions

properties 1---* property_documents
properties 1---* property_media
properties 1---* property_verifications (historical — is_latest flag)
properties 1---1 rera_records
properties 1---* auctions (historical — partial unique enforces one active)
properties 1---* investigator_assignments
properties 1---* gps_locked_media
properties 1---* watchlists

auctions 1---* bids
auctions 1---* bid_ledger
auctions 1---1 auction_certificates
auctions 1---* payments
auctions 1---* deposits
auctions 1---* disputes
auctions 1---* watchlists

buyers 1---* bids
buyers 1---* deposits
buyers 1---* watchlists

investigators 1---* investigator_assignments
investigators 1---* investigator_visits

investigator_assignments 1---* investigator_visits
investigator_visits 1---* gps_locked_media

bids 1---1 bid_ledger
payments 1---* refunds
payments 1---* deposits

disputes 1---* dispute_messages
```
