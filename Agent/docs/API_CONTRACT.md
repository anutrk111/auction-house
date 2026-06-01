# API Contract

**Base URL**: `https://api.auctionplatform.com/v1` (prod) / `http://localhost:4000/v1` (dev)

**Content-Type**: `application/json`

**Auth**: `Authorization: Bearer <access_token>`

**Common Error Codes**:
- `400` Bad Request
- `401` Unauthorized
- `403` Forbidden
- `404` Not Found
- `409` Conflict
- `422` Validation Error
- `429` Rate Limited
- `500` Internal Server Error

**Common Error Response**:
```json
{
  "statusCode": 400,
  "message": "Error description",
  "error": "Bad Request",
  "errors": [{ "field": "propertyId", "message": "Invalid property ID" }]
}
```

---

## 1. Auth

### 1.1 Register
- **Method**: POST
- **URL**: `/auth/register`
- **Auth**: None
- **Purpose**: Register new user (buyer/seller)
- **Request**:
```json
{
  "email": "user@example.com",
  "phone": "+919876543210",
  "password": "StrongPass1!",
  "fullName": "Rajesh Kumar",
  "role": "buyer | seller",
  "acceptTerms": true,
  "consentForDpdp": true
}
```
- **Response** (201):
```json
{
  "userId": "uuid",
  "email": "user@example.com",
  "role": "buyer",
  "accessToken": "jwt...",
  "refreshToken": "jwt..."
}
```
- **Errors**: 400 (validation), 409 (email/phone exists), 422 (invalid role)
- **Used by**: Buyer Website, Buyer Mobile, Seller Dashboard

### 1.2 Login
- **Method**: POST
- **URL**: `/auth/login`
- **Auth**: None
- **Purpose**: Authenticate user
- **Request**:
```json
{
  "email": "user@example.com",
  "password": "StrongPass1!"
}
```
- **Response** (200):
```json
{
  "userId": "uuid",
  "email": "user@example.com",
  "role": "buyer",
  "accessToken": "jwt...",
  "refreshToken": "jwt...",
  "kycStatus": "pending | verified | rejected"
}
```
- **Errors**: 401 (invalid credentials), 423 (account locked)
- **Used by**: All frontends

### 1.3 Refresh Token
- **Method**: POST
- **URL**: `/auth/refresh`
- **Auth**: Bearer refresh token
- **Purpose**: Rotate access token
- **Request**:
```json
{
  "refreshToken": "jwt..."
}
```
- **Response** (200):
```json
{
  "accessToken": "jwt...",
  "refreshToken": "jwt..."
}
```
- **Errors**: 401 (invalid/expired refresh token)
- **Used by**: All frontends

### 1.4 Logout
- **Method**: POST
- **URL**: `/auth/logout`
- **Auth**: All authenticated
- **Purpose**: Invalidate session
- **Request**: (empty body)
- **Response** (200): `{ "message": "Logged out" }`
- **Errors**: 401
- **Used by**: All frontends

### 1.5 Send OTP
- **Method**: POST
- **URL**: `/auth/send-otp`
- **Auth**: None
- **Purpose**: Send OTP to phone for verification
- **Request**:
```json
{
  "phone": "+919876543210",
  "purpose": "login | kyc | password_reset"
}
```
- **Response** (200):
```json
{
  "message": "OTP sent",
  "expiresIn": 300
}
```
- **Used by**: All frontends

### 1.6 Verify OTP
- **Method**: POST
- **URL**: `/auth/verify-otp`
- **Auth**: None
- **Purpose**: Verify OTP and authenticate
- **Request**:
```json
{
  "phone": "+919876543210",
  "otp": "123456",
  "purpose": "login"
}
```
- **Response** (200):
```json
{
  "accessToken": "jwt...",
  "refreshToken": "jwt..."
}
```
- **Used by**: All frontends

### 1.7 Forgot Password
- **Method**: POST
- **URL**: `/auth/forgot-password`
- **Auth**: None
- **Purpose**: Send password reset link
- **Request**:
```json
{
  "email": "user@example.com"
}
```
- **Response** (200): `{ "message": "Reset link sent" }`
- **Used by**: All frontends

### 1.8 Reset Password
- **Method**: POST
- **URL**: `/auth/reset-password`
- **Auth**: None
- **Purpose**: Reset password with token
- **Request**:
```json
{
  "token": "reset_token",
  "password": "NewStrongPass1!"
}
```
- **Response** (200): `{ "message": "Password reset successful" }`
- **Used by**: All frontends

### 1.9 Biometric Register Challenge
- **Method**: POST
- **URL**: `/auth/biometric/register-challenge`
- **Auth**: All authenticated
- **Purpose**: Get WebAuthn registration challenge for biometric auth
- **Request**:
```json
{
  "deviceName": "iPhone 15",
  "platform": "ios"
}
```
- **Response** (200):
```json
{
  "challenge": "base64url-encoded-challenge",
  "rp": { "name": "Auction Platform", "id": "auctionplatform.com" },
  "user": { "id": "uuid", "name": "user@example.com", "displayName": "Rajesh Kumar" },
  "pubKeyCredParams": [{ "type": "public-key", "alg": -7 }],
  "timeout": 60000
}
```
- **Errors**: 400 (device already registered)
- **Used by**: Buyer Mobile, Buyer Website

### 1.10 Biometric Register
- **Method**: POST
- **URL**: `/auth/biometric/register`
- **Auth**: All authenticated
- **Purpose**: Complete biometric credential registration
- **Request**:
```json
{
  "credentialId": "base64url...",
  "publicKey": "cose-key...",
  "clientDataJSON": "base64url...",
  "attestationObject": "base64url...",
  "deviceId": "device-uuid",
  "deviceName": "iPhone 15",
  "platform": "ios"
}
```
- **Response** (201):
```json
{
  "credentialId": "uuid",
  "message": "Biometric registered successfully"
}
```
- **Used by**: Buyer Mobile, Buyer Website

### 1.11 Biometric Login Challenge
- **Method**: POST
- **URL**: `/auth/biometric/login-challenge`
- **Auth**: None
- **Purpose**: Get WebAuthn assertion challenge for biometric login
- **Request**:
```json
{
  "email": "user@example.com"
}
```
- **Response** (200):
```json
{
  "challenge": "base64url...",
  "allowCredentials": [
    { "type": "public-key", "id": "base64url...", "transports": ["internal"] }
  ],
  "timeout": 60000
}
```
- **Errors**: 404 (no credentials found for user)
- **Used by**: Buyer Mobile, Buyer Website

### 1.12 Biometric Login
- **Method**: POST
- **URL**: `/auth/biometric/login`
- **Auth**: None
- **Purpose**: Authenticate with biometric credential
- **Request**:
```json
{
  "credentialId": "base64url...",
  "clientDataJSON": "base64url...",
  "authenticatorData": "base64url...",
  "signature": "base64url...",
  "userHandle": "uuid"
}
```
- **Response** (200):
```json
{
  "accessToken": "jwt...",
  "refreshToken": "jwt..."
}
```
- **Errors**: 401 (signature verification failed)
- **Used by**: Buyer Mobile, Buyer Website

### 1.13 Delete Biometric Credential
- **Method**: DELETE
- **URL**: `/auth/biometric/:credentialId`
- **Auth**: All authenticated
- **Purpose**: Remove a registered biometric credential
- **Response** (200): `{ "message": "Credential removed" }`
- **Used by**: Buyer Mobile, Buyer Website

### 1.14 Contact Form
- **Method**: POST
- **URL**: `/auth/contact`
- **Auth**: None
- **Purpose**: Submit public contact/enquiry form
- **Request**:
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "+919876543210",
  "message": "I have a question about bidding..."
}
```
- **Response** (200):
```json
{
  "ticketId": "uuid",
  "message": "We'll get back to you shortly"
}
```
- **Used by**: Public Website Contact Page

---

## 2. Users

### 2.1 Get Profile
- **Method**: GET
- **URL**: `/users/me`
- **Auth**: All authenticated
- **Purpose**: Get current user profile
- **Response** (200):
```json
{
  "userId": "uuid",
  "email": "user@example.com",
  "phone": "+919876543210",
  "fullName": "Rajesh Kumar",
  "role": "buyer",
  "kycStatus": "verified",
  "avatarUrl": "https://s3...",
  "createdAt": "ISO8601",
  "buyerProfile": { "bidCount": 12, "wonCount": 3 },
  "sellerProfile": { "listedCount": 5, "soldCount": 2 }
}
```
- **Used by**: All frontends

### 2.2 Update Profile
- **Method**: PATCH
- **URL**: `/users/me`
- **Auth**: All authenticated
- **Purpose**: Update user profile details
- **Request**:
```json
{
  "fullName": "New Name",
  "phone": "+919876543211",
  "avatarUrl": "https://s3..."
}
```
- **Response** (200): updated user object
- **Used by**: All frontends

### 2.3 Change Password
- **Method**: POST
- **URL**: `/users/change-password`
- **Auth**: All authenticated
- **Purpose**: Change current password
- **Request**:
```json
{
  "currentPassword": "OldPass1!",
  "newPassword": "NewPass1!"
}
```
- **Response** (200): `{ "message": "Password changed" }`
- **Used by**: All frontends

### 2.4 Get User By ID (Admin)
- **Method**: GET
- **URL**: `/users/:userId`
- **Auth**: admin, super_admin
- **Purpose**: Get any user profile
- **Response** (200): full user object with roles and KYC status
- **Used by**: Admin Dashboard

### 2.5 List Users (Admin)
- **Method**: GET
- **URL**: `/users`
- **Auth**: admin, super_admin
- **Purpose**: List users with filters
- **Query**: `?role=buyer&kycStatus=verified&page=1&limit=20`
- **Response** (200):
```json
{
  "data": [userObjects],
  "total": 100,
  "page": 1,
  "limit": 20
}
```
- **Used by**: Admin Dashboard

### 2.6 Update User Role (Admin)
- **Method**: PATCH
- **URL**: `/users/:userId/role`
- **Auth**: super_admin
- **Purpose**: Change user role
- **Request**:
```json
{
  "role": "investigator"
}
```
- **Response** (200): updated user object
- **Used by**: Admin Dashboard

### 2.7 Suspend User (Admin)
- **Method**: POST
- **URL**: `/users/:userId/suspend`
- **Auth**: admin, super_admin
- **Purpose**: Suspend user account
- **Request**:
```json
{
  "reason": "Fraudulent activity detected",
  "durationDays": 30
}
```
- **Response** (200): `{ "message": "User suspended" }`
- **Used by**: Admin Dashboard

---

## 3. KYC

### 3.1 Submit KYC
- **Method**: POST
- **URL**: `/kyc/submit`
- **Auth**: All authenticated
- **Purpose**: Submit KYC documents
- **Request** (multipart/form-data):
```
fullName: "Rajesh Kumar"
panNumber: "ABCDE1234F"        (transmitted over TLS, encrypted server-side, never stored raw)
aadhaarNumber: "123412341234"  (transmitted over TLS, encrypted server-side, never stored raw)
panDocument: (file upload)
aadhaarFront: (file upload)
aadhaarBack: (file upload)
addressProof: (file upload)
consentDpdp: true
```
**SECURITY NOTE**: Raw PAN and Aadhaar numbers are transmitted over TLS, verified against external APIs, then immediately encrypted (AES-256-GCM). Only the encrypted ciphertext, a SHA-256 hash (for dedup), and last-4 digits (for UI masking) are persisted.
- **Response** (201):
```json
{
  "kycId": "uuid",
  "status": "pending",
  "message": "KYC submitted for verification"
}
```
- **Errors**: 409 (already submitted), 422 (invalid PAN format)
- **Used by**: Buyer Website, Buyer Mobile, Seller Dashboard

### 3.2 Get KYC Status
- **Method**: GET
- **URL**: `/kyc/status`
- **Auth**: All authenticated
- **Purpose**: Get current KYC status
- **Response** (200):
```json
{
  "kycId": "uuid",
  "status": "pending | verified | rejected",
  "panVerified": true,
  "panLast4": "1234",
  "aadhaarVerified": false,
  "aadhaarLast4": "2341",
  "rejectionReason": "Document unclear",
  "submittedAt": "ISO8601",
  "verifiedAt": "ISO8601 | null"
}
```
**PRIVACY**: Only last-4 digits are returned. Admin UI MUST display masked values (e.g., `XXXXXX1234`).
- **Used by**: All frontends

### 3.3 List KYC Submissions (Admin)
- **Method**: GET
- **URL**: `/kyc`
- **Auth**: admin, super_admin, support
- **Purpose**: List KYC submissions for review. Support staff can view but not verify.
- **Query**: `?status=pending&page=1&limit=20`
- **Response** (200):
```json
{
  "data": [kycObjects],
  "total": 50,
  "page": 1
}
```
- **Used by**: Admin Dashboard

### 3.4 Verify KYC (Admin)
- **Method**: POST
- **URL**: `/kyc/:kycId/verify`
- **Auth**: admin, super_admin
- **Purpose**: Approve or reject KYC
- **Request**:
```json
{
  "action": "approve | reject",
  "rejectionReason": "Document mismatch",
  "verifiedBy": "adminUserId"
}
```
- **Response** (200):
```json
{
  "kycId": "uuid",
  "status": "verified | rejected"
}
```
- **Used by**: Admin Dashboard

### 3.5 Get KYC Detail (Admin)
- **Method**: GET
- **URL**: `/kyc/:kycId`
- **Auth**: admin, super_admin, support
- **Purpose**: Get full KYC submission details for admin review. Returns masked identity numbers.
- **Response** (200):
```json
{
  "kycId": "uuid",
  "userId": "uuid",
  "fullName": "Rajesh Kumar",
  "panLast4": "1234",
  "panVerified": true,
  "panVerificationData": { "status": "valid", "provider": "nsdl" },
  "aadhaarLast4": "2341",
  "aadhaarVerified": false,
  "panDocumentUrl": "https://s3...",
  "aadhaarFrontUrl": "https://s3...",
  "aadhaarBackUrl": "https://s3...",
  "addressProofUrl": "https://s3...",
  "status": "pending | verified | rejected",
  "rejectionReason": null,
  "submittedAt": "ISO8601",
  "verifiedAt": null
}
```
**PRIVACY**: Only last-4 digits of PAN/Aadhaar are revealed in API responses.
- **Errors**: 404 (KYC not found)
- **Used by**: Admin Dashboard

---

## 4. Properties

### 4.1 List Properties
- **Method**: GET
- **URL**: `/properties`
- **Auth**: None (public)
- **Purpose**: Browse/search properties
- **Query**: `?search=keyword&city=mumbai&type=apartment&minPrice=1000000&maxPrice=50000000&status=upcoming&page=1&limit=20&sortBy=createdAt&sortOrder=desc`
- **Response** (200):
```json
{
  "data": [
    {
      "propertyId": "uuid",
      "title": "3 BHK Apartment in Andheri",
      "description": "..." ,
      "price": 25000000,
      "reservePrice": 20000000,
      "type": "apartment | villa | land | commercial | industrial",
      "city": "mumbai",
      "state": "maharashtra",
      "areaSqft": 1200,
      "bedrooms": 3,
      "bathrooms": 2,
      "status": "draft | pending_verification | verified | upcoming | active | sold | cancelled",
      "hasVerificationBadge": true,
      "media": [
        {
          "mediaId": "uuid",
          "type": "image | video | tour_360",
          "url": "https://s3..."
        }
      ],
      "sellerId": "uuid",
      "sellerName": "Property Seller",
      "createdAt": "ISO8601",
      "endDate": "ISO8601"
    }
  ],
  "total": 200,
  "page": 1,
  "limit": 20,
  "filters": { "cities": ["mumbai", "delhi"], "types": ["apartment"] }
}
```
- **Used by**: Buyer Website, Buyer Mobile

### 4.2 Get Property Detail
- **Method**: GET
- **URL**: `/properties/:propertyId`
- **Auth**: None (public)
- **Purpose**: Get full property details
- **Response** (200): full property object with all media, documents, verification status, RERA info, seller info (anonymized)
- **Used by**: Buyer Website, Buyer Mobile

### 4.3 Create Property (Seller)
- **Method**: POST
- **URL**: `/properties`
- **Auth**: seller
- **Purpose**: List new property for auction
- **Request**:
```json
{
  "title": "3 BHK Apartment in Andheri",
  "description": "Well maintained...",
  "price": 25000000,
  "reservePrice": 20000000,
  "type": "apartment",
  "city": "mumbai",
  "state": "maharashtra",
  "address": "Andheri West",
  "pincode": "400053",
  "areaSqft": 1200,
  "bedrooms": 3,
  "bathrooms": 2,
  "reraNumber": "MH-12345-2024",
  "latitude": 19.1136,
  "longitude": 72.8697,
  "features": ["gym", "pool", "parking"],
  "documents": ["doc-uuid-1", "doc-uuid-2"]
}
```
- **Response** (201):
```json
{
  "propertyId": "uuid",
  "status": "draft",
  "message": "Property created, awaiting document verification"
}
```
- **Errors**: 400 (missing fields), 422 (invalid RERA)
- **Used by**: Seller Dashboard

### 4.4 Update Property (Seller)
- **Method**: PATCH
- **URL**: `/properties/:propertyId`
- **Auth**: seller (owner)
- **Purpose**: Update property details
- **Request**: (same fields as create, partial allowed)
- **Response** (200): updated property object
- **Used by**: Seller Dashboard

### 4.5 Delete Property (Seller)
- **Method**: DELETE
- **URL**: `/properties/:propertyId`
- **Auth**: seller (owner), admin
- **Purpose**: Remove property listing
- **Response** (200): `{ "message": "Property deleted" }`
- **Errors**: 409 (auction in progress)
- **Used by**: Seller Dashboard

### 4.6 Verify Property (Admin)
- **Method**: POST
- **URL**: `/properties/:propertyId/verify`
- **Auth**: admin, super_admin
- **Purpose**: Mark property as verified
- **Request**:
```json
{
  "action": "verify | reject",
  "rejectionReason": "Incomplete documents"
}
```
- **Response** (200):
```json
{
  "propertyId": "uuid",
  "status": "verified | rejected"
}
```
- **Used by**: Admin Dashboard

### 4.7 Get Property Documents (Public)
- **Method**: GET
- **URL**: `/properties/:propertyId/documents`
- **Auth**: None (public)
- **Purpose**: List verified property document metadata. Full document access requires authenticated signed URL.
- **Response** (200):
```json
{
  "data": [
    {
      "documentId": "uuid",
      "type": "title_deed | tax_receipt | encumbrance | rera_certificate | other",
      "originalFilename": "title_deed.pdf",
      "fileSizeBytes": 204800,
      "mimeType": "application/pdf",
      "verified": true,
      "uploadedAt": "ISO8601"
    }
  ]
}
```
**NOTE**: File URLs are NOT included in public responses. Only metadata is exposed.
- **Used by**: Buyer Website, Buyer Mobile (metadata only)

### 4.8 Get Document Signed URL (Authenticated)
- **Method**: POST
- **URL**: `/properties/:propertyId/documents/:documentId/signed-url`
- **Auth**: seller (owner), buyer (deposit held), admin, investigator
- **Purpose**: Generate a time-limited signed URL to access the actual document
- **Request**:
```json
{
  "purpose": "view | download"
}
```
- **Response** (200):
```json
{
  "signedUrl": "https://s3.ap-south-1.amazonaws.com/...?X-Amz-Expires=300&X-Amz-Signature=...",
  "expiresIn": 300,
  "documentId": "uuid"
}
```
- **Errors**: 401 (no access), 403 (KYC not complete for buyer)
- **Used by**: Seller Dashboard, Admin Dashboard, Buyer Website (won auctions)

### 4.9 Get Property Verification
- **Method**: GET
- **URL**: `/property-verifications/:propertyId`
- **Auth**: None (public - badge only), seller (owner), admin
- **Purpose**: Get property verification status and report summary
- **Response** (200):
```json
{
  "propertyId": "uuid",
  "hasVerificationBadge": true,
  "latestVerificationId": "uuid",
  "verificationVersion": 2,
  "propertyCondition": "good",
  "occupancyStatus": "vacant",
  "verifiedAt": "ISO8601",
  "investigatorName": "Anil Sharma",
  "mediaCount": 12,
  "has360Tour": true
}
```
For public requests, returns only badge status. Full report for owner/admin.
- **Used by**: Buyer Website (badge), Seller Dashboard (full), Admin Dashboard (full)

---

## 5. Property Media

### 5.1 Upload Media
- **Method**: POST
- **URL**: `/properties/:propertyId/media`
- **Auth**: seller (owner), investigator
- **Purpose**: Upload images, videos, 360° tours
- **Request** (multipart/form-data):
```
files: (multiple files)
type: "image | video | tour_360"
```
- **Response** (201):
```json
{
  "media": [
    {
      "mediaId": "uuid",
      "url": "https://s3...",
      "type": "image",
      "createdAt": "ISO8601"
    }
  ]
}
```
- **Used by**: Seller Dashboard, Investigator Mobile

### 5.2 Delete Media
- **Method**: DELETE
- **URL**: `/properties/:propertyId/media/:mediaId`
- **Auth**: seller (owner), admin
- **Purpose**: Remove media
- **Response** (200): `{ "message": "Media deleted" }`
- **Used by**: Seller Dashboard

### 5.3 Get 360° Tour
- **Method**: GET
- **URL**: `/properties/:propertyId/media/360`
- **Auth**: None (public)
- **Purpose**: Get 360° tour data for property
- **Response** (200):
```json
{
  "tourUrl": "https://s3...",
  "createdAt": "ISO8601",
  "verifiedByInvestigator": true
}
```
- **Used by**: Buyer Website, Buyer Mobile

---

## 6. Auctions

### 6.1 Create Auction (Seller)
- **Method**: POST
- **URL**: `/auctions`
- **Auth**: seller
- **Purpose**: Create auction for a property
- **Request**:
```json
{
  "propertyId": "uuid",
  "startTime": "ISO8601",
  "endTime": "ISO8601",
  "reservePrice": 20000000,
  "minBidIncrement": 100000,
  "depositAmount": 500000,
  "autoExtendEnabled": true,
  "autoExtendDuration": 300,
  "maxAutoExtensions": 5,
  "termsAndConditions": "Standard auction terms..."
}
```
- **Response** (201):
```json
{
  "auctionId": "uuid",
  "status": "scheduled | active | ended | cancelled",
  "message": "Auction created successfully"
}
```
- **Errors**: 400 (missing/invalid dates), 409 (property in another auction)
- **Used by**: Seller Dashboard

### 6.2 Get Auction Detail
- **Method**: GET
- **URL**: `/auctions/:auctionId`
- **Auth**: None (public)
- **Purpose**: Get auction details with current bid info
- **Response** (200):
```json
{
  "auctionId": "uuid",
  "propertyId": "uuid",
  "property": { propertyObject },
  "status": "scheduled | active | ended | cancelled",
  "startTime": "ISO8601",
  "endTime": "ISO8601",
  "reservePrice": 20000000,
  "minBidIncrement": 100000,
  "depositAmount": 500000,
  "currentHighestBid": 21000000,
  "currentHighestBidder": "anonymized | uuid",
  "totalBids": 15,
  "bidCountdown": 120,
  "autoExtendEnabled": true,
  "autoExtendDuration": 300,
  "winnerId": "uuid | null",
  "winningBid": 25000000,
  "statusHistory": [
    { "status": "scheduled", "timestamp": "ISO8601" },
    { "status": "active", "timestamp": "ISO8601" }
  ]
}
```
- **Used by**: Buyer Website, Buyer Mobile, Seller Dashboard

### 6.3 List Auctions
- **Method**: GET
- **URL**: `/auctions`
- **Auth**: None (public)
- **Purpose**: Browse auctions
- **Query**: `?status=active&city=mumbai&page=1&limit=20`
- **Response** (200):
```json
{
  "data": [auctionObjects],
  "total": 50,
  "page": 1
}
```
- **Used by**: Buyer Website, Buyer Mobile

### 6.4 Cancel Auction (Seller/Admin)
- **Method**: POST
- **URL**: `/auctions/:auctionId/cancel`
- **Auth**: seller (owner), admin
- **Purpose**: Cancel auction
- **Request**:
```json
{
  "reason": "Property no longer available"
}
```
- **Response** (200): `{ "message": "Auction cancelled" }`
- **Errors**: 400 (auction already ended)
- **Used by**: Seller Dashboard, Admin Dashboard

### 6.5 End Auction Early (Admin)
- **Method**: POST
- **URL**: `/auctions/:auctionId/end-early`
- **Auth**: admin, super_admin
- **Purpose**: Force end an active auction
- **Request**:
```json
{
  "reason": "Admin intervention required"
}
```
- **Response** (200):
```json
{
  "auctionId": "uuid",
  "status": "ended",
  "winnerId": "uuid | null",
  "winningBid": 25000000
}
```
- **Used by**: Admin Dashboard

### 6.6 Get Auction Status Stream (WebSocket)
- **Method**: WebSocket
- **URL**: `wss://api.auctionplatform.com/ws/auctions/:auctionId`
- **Auth**: Bearer token (optional for public viewing)
- **Purpose**: Real-time auction updates
- **Events sent to client**:
```json
{
  "type": "bid_placed",
  "data": {
    "bidId": "uuid",
    "amount": 21000000,
    "bidder": "anonymized",
    "timestamp": "ISO8601",
    "currentCountdown": 120
  }
}
// Also: auction_ended, auction_extended, auction_cancelled
```
- **Used by**: Buyer Website (live auction page), Buyer Mobile

---

## 7. Bids

### 7.1 Place Bid
- **Method**: POST
- **URL**: `/bids/place`
- **Auth**: buyer
- **Purpose**: Place a bid in active auction
- **Request**:
```json
{
  "auctionId": "uuid",
  "amount": 21000000
}
```
- **Response** (201):
```json
{
  "bidId": "uuid",
  "auctionId": "uuid",
  "amount": 21000000,
  "status": "active | outbid | winning",
  "position": 1,
  "message": "Bid placed successfully"
}
```
- **Errors**: 400 (bid too low), 401 (KYC not verified), 402 (deposit required), 409 (auction ended)
- **Used by**: Buyer Website, Buyer Mobile

### 7.2 Get Bid History
- **Method**: GET
- **URL**: `/bids/history/:auctionId`
- **Auth**: None (public)
- **Purpose**: Get all bids for an auction
- **Response** (200):
```json
{
  "data": [
    {
      "bidId": "uuid",
      "amount": 20000000,
      "bidderLabel": "Bidder 1",
      "bidderId": "anonymized",
      "timestamp": "ISO8601",
      "isWinning": false
    }
  ],
  "total": 15
}
```
- **Used by**: Buyer Website, Buyer Mobile, Seller Dashboard

### 7.3 Get My Bids
- **Method**: GET
- **URL**: `/bids/mine`
- **Auth**: buyer
- **Purpose**: Get current user's bid history
- **Query**: `?status=active&page=1&limit=20`
- **Response** (200):
```json
{
  "data": [
    {
      "bidId": "uuid",
      "auctionId": "uuid",
      "propertyTitle": "3 BHK in Andheri",
      "amount": 21000000,
      "status": "active | outbid | won | lost",
      "timestamp": "ISO8601"
    }
  ]
}
```
- **Used by**: Buyer Website, Buyer Mobile

### 7.4 Get Winning Bid
- **Method**: GET
- **URL**: `/bids/winning/:auctionId`
- **Auth**: None (public)
- **Purpose**: Get final winning bid after auction ends
- **Response** (200):
```json
{
  "winnerId": "anonymized",
  "winningBid": 25000000,
  "bidId": "uuid",
  "certificateId": "uuid",
  "certificateUrl": "https://transparency..."
}
```
- **Used by**: Buyer Website, Buyer Mobile, Public Transparency

### 7.5 Get My Auction Certificates
- **Method**: GET
- **URL**: `/auction-certificates/mine`
- **Auth**: buyer
- **Purpose**: Get all certificates for won auctions by current buyer
- **Query**: `?page=1&limit=20`
- **Response** (200):
```json
{
  "data": [
    {
      "certificateId": "uuid",
      "certificateNumber": "AC-2024-00001",
      "auctionId": "uuid",
      "propertyTitle": "3 BHK in Andheri",
      "finalPrice": 25000000,
      "issuedAt": "ISO8601",
      "certificateUrl": "https://transparency...",
      "qrCodeUrl": "https://s3..."
    }
  ],
  "total": 3
}
```
- **Errors**: 404 (no certificates)
- **Used by**: Buyer Website (My Certificates page), Buyer Mobile

---

## Wat. Watchlists

### Wat.1 Get Watchlists
- **Method**: GET
- **URL**: `/watchlists`
- **Auth**: buyer
- **Purpose**: List buyer's watched properties/auctions
- **Query**: `?page=1&limit=20`
- **Response** (200):
```json
{
  "data": [
    {
      "watchlistId": "uuid",
      "propertyId": "uuid",
      "auctionId": "uuid",
      "propertyTitle": "3 BHK in Andheri",
      "notifyOnBid": true,
      "notifyOnPriceDrop": true,
      "createdAt": "ISO8601",
      "currentHighestBid": 21000000
    }
  ],
  "total": 8
}
```
- **Used by**: Buyer Website (Watchlist page), Buyer Mobile

### Wat.2 Add to Watchlist
- **Method**: POST
- **URL**: `/watchlists`
- **Auth**: buyer
- **Purpose**: Add a property/auction to watchlist
- **Request**:
```json
{
  "propertyId": "uuid",
  "auctionId": "uuid",
  "notifyOnBid": true,
  "notifyOnPriceDrop": true
}
```
- **Response** (201):
```json
{
  "watchlistId": "uuid",
  "message": "Added to watchlist"
}
```
- **Errors**: 409 (already in watchlist)
- **Used by**: Buyer Website (Property Detail, Auction Detail), Buyer Mobile

### Wat.3 Remove from Watchlist
- **Method**: DELETE
- **URL**: `/watchlists/:watchlistId`
- **Auth**: buyer
- **Purpose**: Remove a watchlist entry
- **Response** (200): `{ "message": "Removed from watchlist" }`
- **Errors**: 404 (watchlist entry not found)
- **Used by**: Buyer Website (Watchlist page), Buyer Mobile

---

## 8. Payments

### 8.1 Create Payment Order
- **Method**: POST
- **URL**: `/payments/create-order`
- **Auth**: buyer
- **Purpose**: Create Razorpay order for deposit/full payment
- **Request**:
```json
{
  "type": "deposit | full_payment | commission",
  "auctionId": "uuid",
  "amount": 500000
}
```
- **Response** (201):
```json
{
  "orderId": "razorpay_order_id",
  "amount": 500000,
  "currency": "INR",
  "key": "razorpay_key_id",
  "notes": {
    "userId": "uuid",
    "paymentType": "deposit"
  }
}
```
- **Used by**: Buyer Website, Buyer Mobile

### 8.2 Verify Payment
- **Method**: POST
- **URL**: `/payments/verify`
- **Auth**: buyer
- **Purpose**: Verify Razorpay payment signature
- **Request**:
```json
{
  "razorpayOrderId": "order_id",
  "razorpayPaymentId": "payment_id",
  "razorpaySignature": "signature"
}
```
- **Response** (200):
```json
{
  "paymentId": "uuid",
  "status": "captured",
  "message": "Payment verified"
}
```
- **Errors**: 400 (signature mismatch)
- **Used by**: Buyer Website, Buyer Mobile

### 8.3 Get Payment History
- **Method**: GET
- **URL**: `/payments/history`
- **Auth**: buyer, seller
- **Purpose**: Get payment history
- **Query**: `?type=deposit&page=1&limit=20`
- **Response** (200):
```json
{
  "data": [
    {
      "paymentId": "uuid",
      "type": "deposit | full_payment | payout | refund | commission",
      "amount": 500000,
      "status": "pending | captured | failed | refunded",
      "razorpayOrderId": "order_id",
      "createdAt": "ISO8601"
    }
  ],
  "total": 25
}
```
- **Used by**: Buyer Website, Buyer Mobile, Seller Dashboard

### 8.4 Initiate Payout (Admin/Auto)
- **Method**: POST
- **URL**: `/payments/payout`
- **Auth**: admin, (system)
- **Purpose**: Payout to seller after auction
- **Request**:
```json
{
  "auctionId": "uuid",
  "sellerId": "uuid",
  "amount": 24000000,
  "deductions": {
    "platformFee": 500000,
    "tds": 1200000,
    "gst": 90000
  }
}
```
- **Response** (201):
```json
{
  "payoutId": "uuid",
  "status": "processing",
  "expectedSettlement": "ISO8601"
}
```
- **Used by**: Admin Dashboard (or automated job)

### 8.5 Refund Deposit
- **Method**: POST
- **URL**: `/payments/refund`
- **Auth**: admin, (system)
- **Purpose**: Refund deposit to unsuccessful bidder
- **Request**:
```json
{
  "paymentId": "uuid",
  "reason": "Auction lost",
  "fullRefund": true
}
```
- **Response** (200):
```json
{
  "refundId": "uuid",
  "status": "processing"
}
```
- **Used by**: Admin Dashboard, automated job

### 8.6 Razorpay Webhook
- **Method**: POST
- **URL**: `/payments/webhook`
- **Auth**: Webhook signature
- **Purpose**: Handle Razorpay async events
- **Request**: Razorpay webhook payload
- **Response** (200): `{ "status": "ok" }`
- **Used by**: Backend (system)

---

## 9. RERA

### 9.1 Verify RERA Number
- **Method**: POST
- **URL**: `/rera/verify`
- **Auth**: seller
- **Purpose**: Verify RERA number via state database
- **Request**:
```json
{
  "reraNumber": "MH-12345-2024",
  "state": "maharashtra"
}
```
- **Response** (200):
```json
{
  "valid": true,
  "details": {
    "projectName": "Green Acres",
    "promoterName": "ABC Builders",
    "status": "registered",
    "registrationDate": "ISO8601",
    "expiryDate": "ISO8601",
    "address": "Andheri, Mumbai"
  }
}
```
- **Errors**: 422 (invalid RERA format)
- **Used by**: Seller Dashboard

### 9.2 Get RERA Record
- **Method**: GET
- **URL**: `/rera/:reraId`
- **Auth**: None (public)
- **Purpose**: Get RERA details for a property
- **Response** (200): RERA details object
- **Used by**: Buyer Website, Buyer Mobile

---

## 10. Investigator

### 10.1 Get Assignments
- **Method**: GET
- **URL**: `/investigator/assignments`
- **Auth**: investigator
- **Purpose**: List verification assignments
- **Query**: `?status=pending&page=1&limit=20`
- **Response** (200):
```json
{
  "data": [
    {
      "assignmentId": "uuid",
      "propertyId": "uuid",
      "propertyTitle": "3 BHK in Andheri",
      "propertyAddress": "Andheri West",
      "assignedAt": "ISO8601",
      "status": "pending | in_progress | completed",
      "deadline": "ISO8601",
      "payoutAmount": 2000
    }
  ],
  "total": 10
}
```
- **Used by**: Investigator Mobile

### 10.2 Get Assignment Detail
- **Method**: GET
- **URL**: `/investigator/assignments/:assignmentId`
- **Auth**: investigator, admin
- **Purpose**: Get full assignment details with property and visit info
- **Response** (200):
```json
{
  "assignmentId": "uuid",
  "propertyId": "uuid",
  "propertyTitle": "3 BHK in Andheri",
  "propertyAddress": "Andheri West",
  "assignedAt": "ISO8601",
  "deadline": "ISO8601",
  "status": "pending | accepted | in_progress | completed | cancelled",
  "payoutAmount": 2000,
  "propertyLatitude": 19.1136,
  "propertyLongitude": 72.8697,
  "visits": [
    {
      "visitId": "uuid",
      "status": "in_progress",
      "startTime": "ISO8601"
    }
  ],
  "assignedBy": "admin-uuid"
}
```
- **Errors**: 404 (assignment not found)
- **Used by**: Investigator Mobile, Admin Dashboard

### 10.3 Accept Assignment
- **Method**: POST
- **URL**: `/investigator/assignments/:assignmentId/accept`
- **Auth**: investigator
- **Purpose**: Accept assignment
- **Response** (200):
```json
{
  "assignmentId": "uuid",
  "status": "in_progress"
}
```
- **Used by**: Investigator Mobile

### 10.4 Start Visit
- **Method**: POST
- **URL**: `/investigator/visits`
- **Auth**: investigator
- **Purpose**: Start GPS-tagged property visit
- **Request**:
```json
{
  "assignmentId": "uuid",
  "startLatitude": 19.1136,
  "startLongitude": 72.8697
}
```
- **Response** (201):
```json
{
  "visitId": "uuid",
  "status": "in_progress",
  "startTime": "ISO8601"
}
```
- **Used by**: Investigator Mobile

### 10.5 Record Visit Media
- **Method**: POST
- **URL**: `/investigator/visits/:visitId/media`
- **Auth**: investigator
- **Purpose**: Upload GPS-tagged media
- **Request** (multipart/form-data):
```
files: (images/videos)
mediaType: "photo_360 | photo_regular | video"
latitude: 19.1136
longitude: 72.8697
capturedAt: "ISO8601"
```
- **Response** (201):
```json
{
  "media": [
    {
      "mediaId": "uuid",
      "url": "https://s3...",
      "type": "photo_360",
      "gpsTagged": true,
      "createdAt": "ISO8601"
    }
  ]
}
```
- **Used by**: Investigator Mobile

### 10.6 Submit Visit Report
- **Method**: POST
- **URL**: `/investigator/visits/:visitId/submit`
- **Auth**: investigator
- **Purpose**: Submit verification report
- **Request**:
```json
{
  "propertyCondition": "good | fair | poor",
  "occupancyStatus": "vacant | occupied",
  "verificationNotes": "Property matches listing...",
  "isVerified": true,
  "endLatitude": 19.1136,
  "endLongitude": 72.8697
}
```
- **Response** (200):
```json
{
  "visitId": "uuid",
  "status": "submitted"
}
```
- **Used by**: Investigator Mobile

### 10.7 Get Visit History
- **Method**: GET
- **URL**: `/investigator/visits`
- **Auth**: investigator, admin
- **Purpose**: List all visits by the authenticated investigator (or all visits for admin)
- **Query**: `?status=submitted&page=1&limit=20`
- **Response** (200):
```json
{
  "data": [
    {
      "visitId": "uuid",
      "assignmentId": "uuid",
      "propertyTitle": "3 BHK in Andheri",
      "status": "submitted",
      "startTime": "ISO8601",
      "endTime": "ISO8601",
      "isVerified": true,
      "createdAt": "ISO8601"
    }
  ],
  "total": 25
}
```
- **Used by**: Investigator Mobile, Admin Dashboard

### 10.8 Get Visit Details
- **Method**: GET
- **URL**: `/investigator/visits/:visitId`
- **Auth**: investigator, admin
- **Purpose**: Get visit details
- **Response** (200): full visit object with media, GPS logs, report
- **Used by**: Investigator Mobile, Admin Dashboard

---

## 11. Admin

**V1 Role Restriction**: `support` staff have limited access — they can LIST KYC submissions and VIEW/UPDATE disputes only. All other admin endpoints are `admin`/`super_admin` only.

### 11.1 Dashboard Stats
- **Method**: GET
- **URL**: `/admin/dashboard`
- **Auth**: admin, super_admin
- **Purpose**: Get admin dashboard statistics
- **Response** (200):
```json
{
  "totalUsers": 5000,
  "totalProperties": 1200,
  "activeAuctions": 45,
  "pendingKyc": 150,
  "pendingVerifications": 30,
  "openDisputes": 12,
  "fraudAlerts": 5,
  "revenueThisMonth": 2500000
}
```
- **Used by**: Admin Dashboard

### 11.2 List All Auctions (Admin)
- **Method**: GET
- **URL**: `/admin/auctions`
- **Auth**: admin, super_admin
- **Purpose**: View all auctions with admin controls
- **Query**: `?status=active&page=1&limit=20`
- **Response** (200):
```json
{
  "data": [auctionObjects],
  "total": 200
}
```
- **Used by**: Admin Dashboard

### 11.3 System Config
- **Method**: GET/PATCH
- **URL**: `/admin/config`
- **Auth**: super_admin
- **Purpose**: View/update system configuration
- **Request** (PATCH):
```json
{
  "platformFeePercent": 2.5,
  "tdsThreshold": 5000000,
  "depositPercent": 5,
  "autoExtendDefault": true,
  "maxAutoExtensions": 5
}
```
- **Response** (200): updated config object
- **Used by**: Admin Dashboard

### 11.4 Audit Logs
- **Method**: GET
- **URL**: `/admin/audit-logs`
- **Auth**: admin, super_admin
- **Purpose**: View audit trail
- **Query**: `?entity=users&action=update&page=1&limit=20`
- **Response** (200):
```json
{
  "data": [
    {
      "logId": "uuid",
      "entityType": "users",
      "entityId": "uuid",
      "action": "update",
      "changes": { "role": { "old": "buyer", "new": "investigator" } },
      "performedBy": "admin-uuid",
      "timestamp": "ISO8601"
    }
  ],
  "total": 5000
}
```
- **Used by**: Admin Dashboard

---

## 12. AI Agents

### 12.1 Get Property Valuation
- **Method**: GET
- **URL**: `/ai/valuation/:propertyId`
- **Auth**: buyer, seller
- **Purpose**: Get AI-suggested property valuation
- **Response** (200):
```json
{
  "estimatedPrice": 24500000,
  "priceRange": { "min": 22000000, "max": 27000000 },
  "confidence": 0.85,
  "factors": "Based on 50 comparable properties..."
}
```
- **Used by**: Buyer Website, Seller Dashboard

### 12.2 Get Bid Strategy
- **Method**: POST
- **URL**: `/ai/bid-strategy`
- **Auth**: buyer
- **Purpose**: AI recommends bidding strategy
- **Request**:
```json
{
  "auctionId": "uuid",
  "maxBudget": 30000000
}
```
- **Response** (200):
```json
{
  "recommendedStartBid": 20000000,
  "maxRecommendedBid": 26000000,
  "strategy": "Aggressive early bidding recommended",
  "confidence": 0.75
}
```
- **Used by**: Buyer Website, Buyer Mobile

### 12.3 Get Listing Optimization
- **Method**: POST
- **URL**: `/ai/listing-optimization`
- **Auth**: seller
- **Purpose**: AI suggests improvements for listing
- **Request**:
```json
{
  "propertyId": "uuid"
}
```
- **Response** (200):
```json
{
  "suggestions": [
    "Add more high-quality images",
    "Include floor plan",
    "Update description with key features",
    "Price slightly below market for faster bids"
  ],
  "estimatedImpact": "Could increase bids by 20%"
}
```
- **Used by**: Seller Dashboard

### 12.4 Chat with AI
- **Method**: POST
- **URL**: `/ai/chat`
- **Auth**: User role-specific
- **Purpose**: AI assistant chat
- **Request**:
```json
{
  "message": "How do I place a bid?",
  "context": {
    "page": "auction-detail",
    "auctionId": "uuid"
  }
}
```
- **Response** (200):
```json
{
  "reply": "To place a bid, first ensure your KYC is verified...",
  "suggestedActions": [
    { "label": "Verify KYC", "url": "/kyc" }
  ],
  "conversationId": "uuid"
}
```
- **Used by**: Buyer Website, Seller Dashboard, Buyer Mobile

---

## 13. Fraud

### 13.1 Get Fraud Score
- **Method**: GET
- **URL**: `/fraud/score/:userId`
- **Auth**: admin, super_admin
- **Purpose**: Get user's fraud risk score
- **Response** (200):
```json
{
  "userId": "uuid",
  "overallScore": 15,
  "riskLevel": "low | medium | high | critical",
  "factors": [
    { "name": "device_fingerprint", "score": 5, "detail": "New device detected" },
    { "name": "bid_velocity", "score": 2, "detail": "Normal bid frequency" },
    { "name": "kyc_confidence", "score": 8, "detail": "Verified identity" }
  ],
  "lastUpdated": "ISO8601"
}
```
- **Used by**: Admin Dashboard

### 13.2 Report Fraud Event
- **Method**: POST
- **URL**: `/fraud/events`
- **Auth**: admin, (system)
- **Purpose**: Log a fraud event
- **Request**:
```json
{
  "userId": "uuid",
  "eventType": "kyc_mismatch | suspicious_bid | multiple_accounts | unusual_payment | ip_anomaly",
  "severity": "low | medium | high | critical",
  "details": { "field": "value" },
  "source": "system | admin | automated"
}
```
- **Response** (201):
```json
{
  "eventId": "uuid",
  "status": "flagged"
}
```
- **Used by**: Admin Dashboard, Fraud Detection System

### 13.3 List Fraud Events (Admin)
- **Method**: GET
- **URL**: `/fraud/events`
- **Auth**: admin, super_admin
- **Purpose**: List fraud events for review
- **Query**: `?severity=high&page=1&limit=20`
- **Response** (200):
```json
{
  "data": [fraudEventObjects],
  "total": 50
}
```
- **Used by**: Admin Dashboard

### 13.4 Get Fraud Event Detail
- **Method**: GET
- **URL**: `/fraud/events/:eventId`
- **Auth**: admin, super_admin
- **Purpose**: Get full fraud event details
- **Response** (200):
```json
{
  "eventId": "uuid",
  "userId": "uuid",
  "userName": "Rajesh Kumar",
  "eventType": "suspicious_bid",
  "severity": "high",
  "scoreImpact": 20,
  "details": {
    "auctionId": "uuid",
    "bidAmount": 100000000,
    "deviceFingerprint": "abc123",
    "ipAddress": "203.0.113.1",
    "previousBidHistory": "none"
  },
  "source": "automated",
  "status": "flagged",
  "userFraudScore": { "overallScore": 45, "riskLevel": "medium" },
  "resolvedBy": null,
  "resolvedAt": null,
  "createdAt": "ISO8601"
}
```
- **Errors**: 404 (event not found)
- **Used by**: Admin Dashboard

### 13.5 Resolve Fraud Event
- **Method**: POST
- **URL**: `/fraud/events/:eventId/resolve`
- **Auth**: admin, super_admin
- **Purpose**: Mark fraud event as resolved
- **Request**:
```json
{
  "action": "dismissed | user_suspended | escalated",
  "notes": "Reviewed and dismissed - user contacted support"
}
```
- **Response** (200):
```json
{
  "eventId": "uuid",
  "status": "resolved"
}
```
- **Used by**: Admin Dashboard

---

## 14. Notifications

### 14.1 Get Notifications
- **Method**: GET
- **URL**: `/notifications`
- **Auth**: All authenticated
- **Purpose**: List user notifications
- **Query**: `?page=1&limit=20&unreadOnly=true`
- **Response** (200):
```json
{
  "data": [
    {
      "notificationId": "uuid",
      "type": "bid_update | auction_start | auction_end | outbid | won | payment | kyc | dispute_update",
      "title": "You've been outbid!",
      "body": "A new bid of ₹2,10,00,000 has been placed on 3 BHK Andheri",
      "data": { "auctionId": "uuid" },
      "isRead": false,
      "createdAt": "ISO8601"
    }
  ],
  "total": 100,
  "unreadCount": 5
}
```
- **Used by**: All frontends

### 14.2 Mark Notification Read
- **Method**: PATCH
- **URL**: `/notifications/:notificationId/read`
- **Auth**: All authenticated
- **Purpose**: Mark single notification as read
- **Response** (200): updated notification
- **Used by**: All frontends

### 14.3 Mark All Read
- **Method**: POST
- **URL**: `/notifications/read-all`
- **Auth**: All authenticated
- **Purpose**: Mark all notifications as read
- **Response** (200): `{ "message": "All notifications marked as read" }`
- **Used by**: All frontends

### 14.4 Register Push Token
- **Method**: POST
- **URL**: `/notifications/push-token`
- **Auth**: All authenticated
- **Purpose**: Register device push token
- **Request**:
```json
{
  "token": "fcm_token_or_apns_token",
  "platform": "ios | android | web"
}
```
- **Response** (200): `{ "message": "Token registered" }`
- **Used by**: Buyer Mobile, Investigator Mobile

### 14.5 Update Notification Preferences
- **Method**: PATCH
- **URL**: `/notifications/preferences`
- **Auth**: All authenticated
- **Purpose**: Update notification channel preferences
- **Request**:
```json
{
  "email": true,
  "sms": false,
  "push": true,
  "whatsapp": false
}
```
- **Response** (200): updated preferences
- **Used by**: All frontends

---

## 15. Disputes

### 15.1 Create Dispute
- **Method**: POST
- **URL**: `/disputes`
- **Auth**: buyer, seller
- **Purpose**: Raise a dispute
- **Request**:
```json
{
  "type": "property_mismatch | payment_issue | auction_irregularity | fraud | other",
  "auctionId": "uuid",
  "description": "Property condition does not match listing...",
  "evidenceUrls": ["https://s3..."],
  "requestedResolution": "refund | cancellation | investigation"
}
```
- **Response** (201):
```json
{
  "disputeId": "uuid",
  "status": "open",
  "ticketNumber": "DSP-2024-0001"
}
```
- **Used by**: Buyer Website, Buyer Mobile, Seller Dashboard

### 15.2 Get Disputes
- **Method**: GET
- **URL**: `/disputes`
- **Auth**: buyer, seller, admin, support
- **Purpose**: List user's disputes
- **Query**: `?status=open&page=1&limit=20`
- **Response** (200):
```json
{
  "data": [
    {
      "disputeId": "uuid",
      "ticketNumber": "DSP-2024-0001",
      "type": "property_mismatch",
      "status": "open | investigation | resolved | closed",
      "description": "Property condition does not match...",
      "createdAt": "ISO8601",
      "lastUpdated": "ISO8601"
    }
  ],
  "total": 5
}
```
- **Used by**: All frontends

### 15.3 Get Dispute Detail
- **Method**: GET
- **URL**: `/disputes/:disputeId`
- **Auth**: owner of dispute, admin, support
- **Purpose**: Get full dispute details with messages
- **Response** (200):
```json
{
  "disputeId": "uuid",
  "ticketNumber": "DSP-2024-0001",
  "status": "investigation",
  "type": "property_mismatch",
  "description": "...",
  "evidenceUrls": ["https://s3..."],
  "requestedResolution": "refund",
  "assignedTo": "admin-uuid | null",
  "messages": [
    {
      "messageId": "uuid",
      "senderId": "uuid",
      "senderRole": "buyer | admin",
      "content": "Please provide more photos",
      "attachments": ["https://s3..."],
      "timestamp": "ISO8601"
    }
  ],
  "resolution": { "outcome": "refund_issued", "notes": "..." },
  "createdAt": "ISO8601",
  "resolvedAt": "ISO8601 | null"
}
```
- **Used by**: Buyer Website, Seller Dashboard, Admin Dashboard

### 15.4 Update Dispute Status (Admin)
- **Method**: PATCH
- **URL**: `/disputes/:disputeId/status`
- **Auth**: admin, support, super_admin
- **Purpose**: Update dispute status
- **Request**:
```json
{
  "status": "investigation | resolved | closed",
  "assignedTo": "admin-uuid",
  "resolution": {
    "outcome": "refund_issued | cancelled | dismissal",
    "notes": "Refund processed"
  }
}
```
- **Response** (200): updated dispute object
- **Used by**: Admin Dashboard

### 15.5 Send Dispute Message
- **Method**: POST
- **URL**: `/disputes/:disputeId/messages`
- **Auth**: owner of dispute, admin, support
- **Purpose**: Send message in dispute thread
- **Request**:
```json
{
  "content": "Please see the attached photos",
  "attachments": ["https://s3..."]
}
```
- **Response** (201):
```json
{
  "messageId": "uuid",
  "timestamp": "ISO8601"
}
```
- **Used by**: Buyer Website, Seller Dashboard, Admin Dashboard

---

## 16. Analytics

### 16.1 Track Event
- **Method**: POST
- **URL**: `/analytics/track`
- **Auth**: system (internal)
- **Purpose**: Track user analytics event
- **Request**:
```json
{
  "userId": "uuid | null",
  "eventType": "page_view | bid_placed | auction_viewed | search_performed | payment_initiated",
  "properties": {
    "page": "/auctions/123",
    "auctionId": "uuid"
  },
  "timestamp": "ISO8601"
}
```
- **Response** (201): `{ "eventId": "uuid" }`
- **Used by**: All frontends (via backend)

### 16.2 Get Analytics Dashboard (Admin)
- **Method**: GET
- **URL**: `/analytics/dashboard`
- **Auth**: admin, super_admin
- **Purpose**: Get analytics dashboard data
- **Query**: `?period=7d&from=ISO8601&to=ISO8601`
- **Response** (200):
```json
{
  "auctions": { "total": 200, "active": 45, "completed": 150, "cancelled": 5 },
  "users": { "total": 5000, "newThisPeriod": 200, "buyers": 4000, "sellers": 1000 },
  "revenue": { "total": 50000000, "commission": 2500000, "byPeriod": [{ "date": "2024-01-01", "amount": 100000 }] },
  "geography": { "cities": [{"name": "Mumbai", "count": 100}], "states": [{"name": "Maharashtra", "count": 200}] }
}
```
- **Used by**: Admin Dashboard

### 16.3 Export Report
- **Method**: GET
- **URL**: `/analytics/export`
- **Auth**: admin, super_admin
- **Purpose**: Export analytics report
- **Query**: `?type=auctions&format=csv&from=ISO8601&to=ISO8601`
- **Response** (200): CSV/PDF file download
- **Used by**: Admin Dashboard

---

## 17. Public Transparency

### 17.1 Get Public Auction Results
- **Method**: GET
- **URL**: `/transparency/auctions`
- **Auth**: None
- **Purpose**: Public ledger of completed auctions
- **Query**: `?page=1&limit=20`
- **Response** (200):
```json
{
  "data": [
    {
      "auctionId": "uuid",
      "propertyTitle": "3 BHK in Andheri",
      "city": "mumbai",
      "finalPrice": 25000000,
      "reservePrice": 20000000,
      "totalBids": 15,
      "winnerLabel": "Bidder 3",
      "certificateId": "uuid",
      "completedAt": "ISO8601"
    }
  ],
  "total": 100
}
```
- **Used by**: Public Transparency Portal

### 17.2 Verify Auction Certificate
- **Method**: GET
- **URL**: `/transparency/certificates/:certificateId`
- **Auth**: None
- **Purpose**: Verify auction certificate authenticity
- **Response** (200):
```json
{
  "valid": true,
  "certificateId": "uuid",
  "auctionId": "uuid",
  "propertyTitle": "3 BHK in Andheri",
  "finalPrice": 25000000,
  "winnerLabel": "Bidder 3",
  "issuedAt": "ISO8601",
  "verifiedAt": "ISO8601",
  "hash": "sha256..."
}
```
- **Used by**: Public Transparency Portal, Certificate QR scanning

### 17.3 Get Property History
- **Method**: GET
- **URL**: `/transparency/properties/:propertyId/history`
- **Auth**: None
- **Purpose**: View property auction history
- **Response** (200):
```json
{
  "propertyId": "uuid",
  "title": "3 BHK in Andheri",
  "auctions": [
    {
      "auctionId": "uuid",
      "date": "ISO8601",
      "finalPrice": 25000000,
      "status": "completed"
    }
  ]
}
```
- **Used by**: Public Transparency Portal, Buyer Website

### 17.4 Get Platform Stats
- **Method**: GET
- **URL**: `/transparency/stats`
- **Auth**: None
- **Purpose**: Public platform statistics
- **Response** (200):
```json
{
  "totalAuctions": 1000,
  "totalProperties": 1500,
  "totalUsers": 10000,
  "successRate": 0.85,
  "averagePremium": 0.12,
  "topCities": ["Mumbai", "Delhi", "Bangalore", "Pune", "Chennai"],
  "lastUpdated": "ISO8601"
}
```
- **Used by**: Public Transparency Portal, Homepage

---

## 18. AI Agent (Agent 5)

All AI endpoints degrade gracefully to deterministic fallback responses if `OPENAI_API_KEY` is missing or unavailable. AI never executes high-risk actions automatically — it returns proposed actions with `requiresHumanApproval: true`.

### 18.1 AI Chat
- **Method**: POST
- **URL**: `/ai/chat`
- **Auth**: Bearer — buyer, seller, admin, super_admin
- **Purpose**: Chat with AI assistant. Routes to buyer/seller/admin agent based on role.
- **Request**:
```json
{
  "query": "How do I place a bid?",
  "sessionId": "sess_optional",
  "propertyId": "uuid (optional context)",
  "auctionId": "uuid (optional context)"
}
```
- **Response** (200):
```json
{
  "response": "To place a bid, navigate to...",
  "sessionId": "sess_1234"
}
```
- **Security**: AI never places bids, changes prices, or executes financial actions. Logs stored in ai_agent_logs with PAN/token redaction.

### 18.2 Property Valuation
- **Method**: GET
- **URL**: `/ai/valuation/:propertyId`
- **Auth**: Bearer — buyer, seller, admin, super_admin
- **Purpose**: Get AI-based valuation estimate from comparable properties.
- **Response** (200):
```json
{
  "estimatedValue": 5200000,
  "confidence": 70,
  "rangeLow": 4800000,
  "rangeHigh": 5600000,
  "comparableCount": 7,
  "factors": ["Based on 7 comparable residential properties in Mumbai", "..."]
}
```
- **Note**: Not legally binding. Contains disclaimer in response.

### 18.3 Listing Optimization Suggestions
- **Method**: GET
- **URL**: `/ai/listing-suggestions/:propertyId`
- **Auth**: Bearer — seller, admin, super_admin
- **Purpose**: Get AI suggestions to improve property listing quality.
- **Response** (200): Array of suggestion objects:
```json
[
  {
    "field": "description",
    "currentValue": "(empty)",
    "suggestion": "Add a detailed description...",
    "reason": "Properties with detailed descriptions receive 3x more inquiries",
    "impact": "high"
  }
]
```
- **Note**: Suggestions are informational only. Never auto-applied.

### 18.4 Bid Recommendation
- **Method**: GET
- **URL**: `/ai/bid-recommendation/:auctionId`
- **Auth**: Bearer — buyer, admin, super_admin
- **Purpose**: Get AI bid strategy recommendation.
- **Response** (200):
```json
{
  "currentHighestBid": 5000000,
  "suggestedBid": 5200000,
  "reservePrice": 4500000,
  "minIncrement": 100000,
  "bidCount": 12,
  "remainingSeconds": 300,
  "isLastMinute": false,
  "strategy": "Steady bidding — consider incremental bids to gauge competition"
}
```
- **Note**: AI never places a bid. User must manually confirm.

### 18.5 Buyer Recommendations
- **Method**: GET
- **URL**: `/ai/buyer-agent/recommendations`
- **Auth**: Bearer — buyer, admin, super_admin
- **Purpose**: Get personalized property recommendations for the authenticated buyer.

### 18.6 Seller Insights
- **Method**: GET
- **URL**: `/ai/seller-agent/insights`
- **Auth**: Bearer — seller, admin, super_admin
- **Purpose**: Get AI insights into seller's listing performance.

### 18.7 Admin AI Actions (Pending Human Review)
- **Method**: GET
- **URL**: `/ai/admin-agent/actions`
- **Auth**: Bearer — admin, super_admin
- **Purpose**: List AI-suggested actions pending human review.

### 18.8 Approve AI Action
- **Method**: POST
- **URL**: `/ai/admin-agent/actions/:id/approve`
- **Auth**: Bearer — admin, super_admin

### 18.9 Reject AI Action
- **Method**: POST
- **URL**: `/ai/admin-agent/actions/:id/reject`
- **Auth**: Bearer — admin, super_admin
- **Request**: `{ "notes": "Reason for rejection" }`

### 18.10 Document Check
- **Method**: GET
- **URL**: `/ai/document-check/:propertyId`
- **Auth**: Bearer — seller, admin, super_admin
- **Purpose**: Metadata-based document completeness checker.
- **Response** (200):
```json
{
  "propertyId": "uuid",
  "totalDocuments": 2,
  "issues": [
    { "type": "missing_document", "severity": "error", "message": "Required document missing: Encumbrance Certificate" }
  ],
  "hasCriticalIssues": true,
  "missingDocuments": ["encumbrance"],
  "recommendedActions": ["Upload missing documents: Encumbrance Certificate"],
  "disclaimer": "This is an automated metadata check..."
}
```

---

## 19. Fraud Detection (Agent 5)

All fraud endpoints are admin/super_admin only, except `GET /fraud/scores/:userId` which is also accessible by the user themselves.

### 19.1 List Fraud Scores
- **Method**: GET
- **URL**: `/fraud/scores`
- **Auth**: Bearer — admin, super_admin
- **Query Params**: `page`, `limit`, `riskLevel` (low|medium|high|critical)

### 19.2 Get User Fraud Score
- **Method**: GET
- **URL**: `/fraud/scores/:userId`
- **Auth**: Bearer — admin, super_admin, buyer (own), seller (own)
- **Response** (200):
```json
{
  "id": "uuid",
  "userId": "uuid",
  "overallScore": 35,
  "riskLevel": "medium",
  "factors": { "deviceCount": 1, "ipCount": 2, "bidVelocity": 3 },
  "deviceCount": 1,
  "ipCount": 2,
  "bidVelocity": 3,
  "kycConfidence": 90,
  "lastEvaluatedAt": "ISO8601"
}
```

### 19.3 Recalculate Fraud Score
- **Method**: POST
- **URL**: `/fraud/scores/:userId/recalculate`
- **Auth**: Bearer — admin, super_admin

### 19.4 List Fraud Events
- **Method**: GET
- **URL**: `/fraud/events`
- **Auth**: Bearer — admin, super_admin
- **Query Params**: `page`, `limit`, `status`, `severity`, `eventType`

### 19.5 Get Fraud Event
- **Method**: GET
- **URL**: `/fraud/events/:id`
- **Auth**: Bearer — admin, super_admin

### 19.6 Update Fraud Event
- **Method**: PATCH
- **URL**: `/fraud/events/:id`
- **Auth**: Bearer — admin, super_admin
- **Request**:
```json
{
  "status": "resolved",
  "resolutionAction": "dismissed | user_suspended | escalated",
  "resolutionNotes": "Investigated and no issue found"
}
```

### 19.7 List Shill Bidding Alerts
- **Method**: GET
- **URL**: `/fraud/shill-bidding`
- **Auth**: Bearer — admin, super_admin

### 19.8 Analyse Auction for Shill Bidding
- **Method**: GET
- **URL**: `/fraud/shill-bidding/:auctionId`
- **Auth**: Bearer — admin, super_admin
- **Response** (200):
```json
{
  "shillDetected": true,
  "alerts": [
    {
      "type": "rapid_escalation",
      "severity": "high",
      "description": "Rapid bid escalation detected in short time window",
      "details": { "rapidBidsInWindow": 5, "uniqueBidders": 2 }
    }
  ],
  "auctionId": "uuid"
}
```

### 19.9 Flag User as Fraudulent
- **Method**: POST
- **URL**: `/fraud/flag-user`
- **Auth**: Bearer — admin, super_admin
- **Request**: `{ "userId": "uuid", "reason": "Explanation" }`

### 19.10 Submit Human Approval Request
- **Method**: POST
- **URL**: `/fraud/approval-requests`
- **Auth**: Bearer — any authenticated role
- **Purpose**: Submit a request for human approval before executing a risky action (e.g., pause auction, suspend user).
- **Request**:
```json
{
  "action": "pause_auction | suspend_user | approve_kyc | reject_kyc | release_refund | change_reserve | escalate_fraud",
  "entityType": "auction | user | kyc | payment",
  "entityId": "uuid",
  "reason": "Suspected shill bidding",
  "metadata": {}
}
```

### 19.11 List Pending Approval Requests
- **Method**: GET
- **URL**: `/fraud/approval-requests`
- **Auth**: Bearer — admin, super_admin

### 19.12 Approve Request
- **Method**: POST
- **URL**: `/fraud/approval-requests/:id/approve`
- **Auth**: Bearer — admin, super_admin
- **Request**: `{ "notes": "Approved after review" }`

### 19.13 Reject Request
- **Method**: POST
- **URL**: `/fraud/approval-requests/:id/reject`
- **Auth**: Bearer — admin, super_admin
- **Request**: `{ "notes": "Insufficient evidence" }`
