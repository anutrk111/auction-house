# Route Map

**Base URL (Web)**: `https://auctionplatform.com` (prod) / `http://localhost:3000` (dev buyer web)
**Base URL (Seller Dashboard)**: `https://seller.auctionplatform.com` / `http://localhost:3001`
**Base URL (Admin Dashboard)**: `https://admin.auctionplatform.com` / `http://localhost:3002`

---

## 1. Public Routes (No Auth Required)

| # | Page Name | URL Path | User Role | APIs Used | Required State | Empty State | Error State | Loading State |
|---|-----------|----------|-----------|-----------|----------------|-------------|-------------|---------------|
| 1.1 | Home | `/` | Public | GET /properties?limit=6&status=active, GET /transparency/stats | None | N/A | Error banner | Skeleton cards |
| 1.2 | Property Listing | `/properties` | Public | GET /properties?page=&city=&type=&minPrice=&maxPrice=&search= | page, filters | "No properties found" | Retry button | Skeleton list |
| 1.3 | Property Detail | `/properties/:propertyId` | Public | GET /properties/:propertyId, GET /properties/:propertyId/documents (metadata only), GET /property-verifications/:propertyId (badge), POST /properties/:propertyId/documents/:documentId/signed-url (authenticated users), GET /properties/:propertyId/media/360 | propertyId | "Property not found" | Error + back button | Full page skeleton |
| 1.4 | Auction Detail | `/auctions/:auctionId` | Public | GET /auctions/:auctionId, GET /bids/history/:auctionId, WebSocket /ws/auctions/:auctionId | auctionId | "Auction not found" | Error + back button | Skeleton + countdown placeholder |
| 1.5 | Auction Listing | `/auctions` | Public | GET /auctions?status=&city=&page= | page, filters | "No active auctions" | Retry button | Skeleton cards |
| 1.6 | Transparency Portal | `/transparency` | Public | GET /transparency/auctions?page= | page | "No completed auctions yet" | Error banner | Skeleton table |
| 1.7 | Certificate Verification | `/transparency/certificates/:certificateId` | Public | GET /transparency/certificates/:certificateId | certificateId | "Certificate not found" | Error + retry | Skeleton |
| 1.8 | Public Stats | `/transparency/stats` | Public | GET /transparency/stats | None | "Stats not available" | Error banner | Skeleton stats |
| 1.9 | About Us | `/about` | Public | None | None | N/A | N/A | N/A |
| 1.10 | Contact | `/contact` | Public | POST /auth/contact (form) | None | N/A | Validation errors | Spinner on submit |
| 1.11 | FAQ | `/faq` | Public | None | None | N/A | N/A | N/A |
| 1.12 | Terms of Service | `/terms` | Public | None | None | N/A | N/A | N/A |
| 1.13 | Privacy Policy | `/privacy` | Public | None | None | N/A | N/A | N/A |
| 1.14 | Property History | `/transparency/properties/:propertyId/history` | Public | GET /transparency/properties/:propertyId/history | propertyId | "No history found" | Error + back | Skeleton |

---

## 2. Auth Routes (Redirect if logged in)

| # | Page Name | URL Path | User Role | APIs Used | Required State | Empty State | Error State | Loading State |
|---|-----------|----------|-----------|-----------|----------------|-------------|-------------|---------------|
| 2.1 | Login | `/auth/login` | Public (redirect authed) | POST /auth/login | redirectTo | N/A | Error message | Button spinner |
| 2.2 | Register | `/auth/register` | Public (redirect authed) | POST /auth/register | None | N/A | Validation errors | Button spinner |
| 2.3 | Forgot Password | `/auth/forgot-password` | Public | POST /auth/forgot-password | None | N/A | Error message | Button spinner |
| 2.4 | Reset Password | `/auth/reset-password` | Public | POST /auth/reset-password | token (from URL) | "Invalid or expired token" | Error message | Button spinner |
| 2.5 | OTP Login | `/auth/otp` | Public | POST /auth/send-otp, POST /auth/verify-otp | None | N/A | OTP error | Spinner |
| 2.6 | Phone Login | `/auth/phone` | Public | POST /auth/send-otp (phone) | None | N/A | Error | Spinner |
| 2.7 | Biometric Login | `/auth/biometric` | Public (register: authenticated) | POST /auth/biometric/login-challenge, POST /auth/biometric/login, POST /auth/biometric/register-challenge, POST /auth/biometric/register, DELETE /auth/biometric/:credentialId | None | "No biometric registered" | Error | Spinner |

---

## 3. Buyer Routes (Auth: buyer)

| # | Page Name | URL Path | User Role | APIs Used | Required State | Empty State | Error State | Loading State |
|---|-----------|----------|-----------|-----------|----------------|-------------|-------------|---------------|
| 3.1 | Buyer Dashboard | `/buyer/dashboard` | buyer | GET /bids/mine?status=active, GET /watchlists, GET /users/me | kycStatus | "Start bidding!" card | Error banner | Skeleton |
| 3.2 | My Bids | `/buyer/bids` | buyer | GET /bids/mine?page=&status= | page, status filter | "No bids placed yet" | Retry | Skeleton list |
| 3.3 | Watchlist | `/buyer/watchlist` | buyer | GET /watchlists, POST /watchlists, DELETE /watchlists/:watchlistId | None | "Your watchlist is empty" | Retry | Skeleton list |
| 3.4 | Won Auctions | `/buyer/won` | buyer | GET /bids/mine?status=won | None | "No won auctions yet" | Retry | Skeleton list |
| 3.5 | Payment Methods | `/buyer/payments` | buyer | GET /payments/history | None | "No payment history" | Retry | Skeleton list |
| 3.6 | Deposit Funds | `/buyer/deposit` | buyer | POST /payments/create-order, POST /payments/verify | auctionId (optional) | N/A | Payment error | Razorpay checkout |
| 3.7 | My Certificates | `/buyer/certificates` | buyer | GET /auction-certificates/mine | None | "No certificates yet" | Retry | Skeleton list |
| 3.8 | My Disputes | `/buyer/disputes` | buyer | GET /disputes | None | "No disputes raised" | Retry | Skeleton list |
| 3.9 | Raise Dispute | `/buyer/disputes/new` | buyer | POST /disputes | auctionId (optional) | N/A | Validation errors | Spinner |
| 3.10 | Dispute Detail | `/buyer/disputes/:disputeId` | buyer | GET /disputes/:disputeId, POST /disputes/:disputeId/messages | disputeId | "Dispute not found" | Error | Skeleton + messages |
| 3.11 | KYC Form | `/buyer/kyc` | buyer | GET /kyc/status, POST /kyc/submit, POST /properties/:propertyId/documents/:documentId/signed-url | kycStatus | N/A | Upload errors | Skeleton form |
| 3.12 | Profile | `/buyer/profile` | buyer | GET /users/me, PATCH /users/me | None | N/A | Validation errors | Skeleton form |
| 3.13 | Notifications | `/buyer/notifications` | buyer | GET /notifications?page= | page | "No notifications" | Retry | Skeleton list |
| 3.14 | Help/Support | `/buyer/support` | buyer | POST /ai/chat | None | N/A | Error | Spinner |

---

## 4. Seller Routes (Auth: seller)

| # | Page Name | URL Path | User Role | APIs Used | Required State | Empty State | Error State | Loading State |
|---|-----------|----------|-----------|-----------|----------------|-------------|-------------|---------------|
| 4.1 | Seller Dashboard | `/seller/dashboard` | seller | GET /properties?status=active, GET /auctions (seller), GET /users/me, GET /payments/history?type=payout | None | "List your first property!" | Error banner | Skeleton widgets |
| 4.2 | List Property | `/seller/properties/new` | seller | POST /properties, POST /properties/:id/media, POST /rera/verify | None | N/A | Validation errors | Form + spinner |
| 4.3 | Edit Property | `/seller/properties/:propertyId/edit` | seller | GET /properties/:propertyId, PATCH /properties/:propertyId, POST /properties/:id/media | propertyId | "Property not found" | Error | Skeleton form |
| 4.4 | My Properties | `/seller/properties` | seller | GET /properties?status= | page, status filter | "No properties listed" | Retry | Skeleton cards |
| 4.5 | Property Detail (Seller) | `/seller/properties/:propertyId` | seller | GET /properties/:propertyId, GET /property-verifications/:propertyId, POST /properties/:propertyId/documents/:documentId/signed-url, GET /ai/listing-suggestions/:propertyId, GET /ai/document-check/:propertyId | propertyId | "Property not found" | Error | Skeleton |
| 4.6 | Create Auction | `/seller/auctions/new/:propertyId` | seller | POST /auctions, POST /rera/verify | propertyId | N/A | Validation errors | Form spinner |
| 4.7 | Auction Detail (Seller) | `/seller/auctions/:auctionId` | seller | GET /auctions/:auctionId, GET /bids/history/:auctionId | auctionId | "Auction not found" | Error | Skeleton |
| 4.8 | My Auctions | `/seller/auctions` | seller | GET /auctions (seller) | page, status | "No auctions created" | Retry | Skeleton cards |
| 4.9 | Bid Tracking | `/seller/auctions/:auctionId/bids` | seller | GET /bids/history/:auctionId | auctionId | "No bids yet" | Retry | Skeleton table |
| 4.10 | Payouts | `/seller/payouts` | seller | GET /payments/history?type=payout | None | "No payouts yet" | Retry | Skeleton table |
| 4.11 | Documents | `/seller/documents` | seller | GET /properties/:propertyId/documents (metadata), POST /properties/:propertyId/documents/:documentId/signed-url | propertyId | "No documents" | Retry | Skeleton |
| 4.12 | KYC Form | `/seller/kyc` | seller | GET /kyc/status, POST /kyc/submit | kycStatus | N/A | Upload errors | Skeleton form |
| 4.13 | Profile | `/seller/profile` | seller | GET /users/me, PATCH /users/me | None | N/A | Validation errors | Skeleton form |
| 4.14 | My Disputes | `/seller/disputes` | seller | GET /disputes | None | "No disputes" | Retry | Skeleton list |
| 4.15 | Dispute Detail | `/seller/disputes/:disputeId` | seller | GET /disputes/:disputeId, POST /disputes/:disputeId/messages | disputeId | "Dispute not found" | Error | Skeleton |
| 4.16 | Notifications | `/seller/notifications` | seller | GET /notifications | page | "No notifications" | Retry | Skeleton list |

---

## 5. Admin Routes (Auth: admin, super_admin)

| # | Page Name | URL Path | User Role | APIs Used | Required State | Empty State | Error State | Loading State |
|---|-----------|----------|-----------|-----------|----------------|-------------|-------------|---------------|
| 5.1 | Admin Dashboard | `/admin/dashboard` | admin, super_admin | GET /admin/dashboard | None | N/A | Error banner | Skeleton widgets |
| 5.2 | User Management | `/admin/users` | admin, super_admin | GET /users?role=&kycStatus=&page= | filters | "No users found" | Retry | Skeleton table |
| 5.3 | User Detail | `/admin/users/:userId` | admin, super_admin | GET /users/:userId, GET /kyc/status, GET /fraud/score/:userId | userId | "User not found" | Error | Skeleton |
| 5.4 | KYC Queue | `/admin/kyc` | admin, super_admin | GET /kyc?status=pending | None | "No pending KYC" | Retry | Skeleton table |
| 5.5 | KYC Review | `/admin/kyc/:kycId` | admin, super_admin, support | GET /kyc/:kycId (support: view only), POST /kyc/:kycId/verify (admin/super_admin only) | kycId | "KYC not found" | Error | Skeleton |
| 5.6 | Property Management | `/admin/properties` | admin, super_admin | GET /properties?status=&page= | filters | "No properties" | Retry | Skeleton table |
| 5.7 | Property Review | `/admin/properties/:propertyId` | admin, super_admin | GET /properties/:propertyId, POST /properties/:propertyId/verify, GET /property-verifications/:propertyId, POST /properties/:propertyId/documents/:documentId/signed-url, GET /investigator/visits/:visitId | propertyId | "Property not found" | Error | Skeleton |
| 5.8 | Auction Management | `/admin/auctions` | admin, super_admin | GET /admin/auctions?status=&page= | filters | "No auctions" | Retry | Skeleton table |
| 5.9 | Auction Detail (Admin) | `/admin/auctions/:auctionId` | admin, super_admin | GET /auctions/:auctionId, POST /auctions/:auctionId/cancel, POST /auctions/:auctionId/end-early | auctionId | "Auction not found" | Error | Skeleton |
| 5.10 | Fraud Alerts | `/admin/fraud` | admin, super_admin | GET /fraud/events?severity=&status= | filters | "No fraud alerts" | Retry | Skeleton table |
| 5.11 | Fraud Alert Detail | `/admin/fraud/:eventId` | admin, super_admin | GET /fraud/events/:eventId, POST /fraud/events/:eventId/resolve | eventId | "Event not found" | Error | Skeleton |
| 5.12 | Dispute Management | `/admin/disputes` | admin, support | GET /disputes?status=&type= | filters | "No disputes" | Retry | Skeleton table |
| 5.13 | Dispute Review | `/admin/disputes/:disputeId` | admin, support | GET /disputes/:disputeId, PATCH /disputes/:disputeId/status, POST /disputes/:disputeId/messages | disputeId | "Dispute not found" | Error | Skeleton + messages |
| 5.14 | Analytics | `/admin/analytics` | admin, super_admin | GET /analytics/dashboard?period= | period | "No data available" | Retry | Skeleton charts |
| 5.15 | Audit Logs | `/admin/audit-logs` | admin, super_admin | GET /admin/audit-logs?page=&entity=&action= | filters | "No audit logs" | Retry | Skeleton table |
| 5.16 | System Config | `/admin/config` | super_admin | GET /admin/config, PATCH /admin/config | None | N/A | Validation errors | Skeleton form |
| 5.17 | Investigator Assignments | `/admin/investigators` | admin, super_admin | GET /investigator/assignments?status=, GET /investigator/assignments/:assignmentId | filters | "No assignments" | Retry | Skeleton table |
| 5.18 | Investigator Detail | `/admin/investigators/:investigatorId` | admin, super_admin | GET /users/:investigatorId, GET /investigator/assignments?investigatorId=, GET /investigator/assignments/:assignmentId, GET /investigator/visits | investigatorId | "Not found" | Error | Skeleton |

---

## 6. Investigator Routes (Auth: investigator)

| # | Page Name | URL Path (App screen) | User Role | APIs Used | Required State | Empty State | Error State | Loading State |
|---|-----------|----------------------|-----------|-----------|----------------|-------------|-------------|---------------|
| 6.1 | Assignment List | `investigator/assignments` | investigator | GET /investigator/assignments?status= | status filter | "No assignments" | Retry | Skeleton list |
| 6.2 | Assignment Detail | `investigator/assignments/:id` | investigator | GET /investigator/assignments/:assignmentId, POST /investigator/assignments/:assignmentId/accept | assignment id | "Assignment not found" | Error | Skeleton |
| 6.3 | Start Visit | `investigator/visits/new/:assignmentId` | investigator | POST /investigator/visits | assignment id (GPS on) | N/A | GPS error | Spinner + map |
| 6.4 | Visit In Progress | `investigator/visits/:visitId` | investigator | GET /investigator/visits/:visitId, POST /investigator/visits/:visitId/media, POST /investigator/visits/:visitId/submit | visitId | N/A | Upload errors | Camera + form |
| 6.5 | Visit History | `investigator/visits` | investigator | GET /investigator/visits | None | "No visits yet" | Retry | Skeleton list |
| 6.6 | Earnings | `investigator/earnings` | investigator | GET /payments/history?type=payout | None | "No earnings yet" | Retry | Skeleton |
| 6.7 | Profile | `investigator/profile` | investigator | GET /users/me, PATCH /users/me | None | N/A | Validation errors | Skeleton form |

---

## 7. Mobile App (Buyer) - Additional Routes

| # | Screen Name | Route/Path | User Role | APIs Used | Notes |
|---|-------------|-----------|-----------|-----------|-------|
| 7.1 | Splash Screen | `/splash` | Public | GET /users/me (auto-login check) | Check stored token |
| 7.2 | Live Auction | `/auction/:auctionId/live` | buyer | WebSocket, POST /bids/place | Full-screen live view |
| 7.3 | Camera/Capture | `/capture/:context` | investigator | POST /investigator/visits/:visitId/media | Camera integration |
| 7.4 | 360 Viewer | `/property/:propertyId/360` | Public | GET /properties/:propertyId/media/360 | 360° viewer screen |

---

## Route Protection Summary

| Route Group | Auth Required | Role Check | Redirect |
|-------------|---------------|------------|----------|
| `/` , `/properties/*` , `/auctions/*` , `/transparency/*` , `/about` , `/contact` , `/terms` , `/privacy` , `/faq` | No | None | N/A |
| `/auth/*` | No (redirect if authed) | None | `/buyer/dashboard` |
| `/auth/biometric/login*` | No | None | N/A (credential check) |
| `/auth/biometric/register*` | Yes | All authenticated | `/auth/login` |
| `/buyer/*` | Yes | buyer | `/auth/login` |
| `/seller/*` | Yes | seller | `/auth/login` |
| `/admin/*` | Yes | admin, super_admin, support (limited: KYC view + disputes only) | `/auth/login` or 403 |
| `/investigator/*` | Yes | investigator | `/auth/login` |

---

## Plan Routes (Future)

| Route | Plan |
|-------|------|
| `/hi/*` | Hindi language prefix for all public routes |
| `/investor/*` | Future investor relations |
| `/legal/*` | Legal notices, compliance |
