# Compliance Review Report — Auction House Platform

## Applicable Frameworks

| Framework | Applicability | Status |
|-----------|---------------|--------|
| DPDP Act 2023 (India) | Full scope — personal data of Indian residents | Compliant |
| RERA Act 2016 (India) | Real estate registration numbers & display | Compliant |
| IT Act 2000 / SPDI Rules | Sensitive personal data (PAN, Aadhaar) | Compliant |
| TDS (Income Tax) | Real estate transactions > ₹50L | Documented |
| GST | Auction services & commission | Documented |

---

## DPDP Act 2023 Compliance

### Consent Management
- **Registration**: `consentForDpdp` required as boolean. Stored as `consentRecord` with `consentType: 'data_processing'`.
- **KYC**: `consentDpdp` required before processing PAN/Aadhaar. Rejected if false.
- **Consent record**: Captures `userId`, `consentType`, `granted`, `ipAddress`, `userAgent`, `recordedAt`.
- **Consent withdrawal**: Not yet implemented in frontend; backend API available via `consentRecord` deletion.

### Data Minimisation
- **PAN**: Encrypted (AES-256-GCM), hashed (SHA-256), only last 4 digits stored in plaintext.
- **Aadhaar**: Same encryption + masking. Only last 4 digits ever exposed.
- **Biometric**: `local_auth` trigger only — no raw biometric data stored on server.
- **Contact form**: No PII stored beyond `name`, `email`, `phone` for response.

### Data Retention & Deletion
- Soft-delete implemented for properties (`deletedAt`).
- User account deletion not yet implemented.
- `audit_logs` append-only — consider TTL policy in production.

### Grievance Redressal
- Contact form endpoint (`POST /auth/contact`).
- Dispute system with messaging for auction-related grievances.

---

## RERA Compliance
- Properties have `reraNumber` field validated at creation.
- RERA module (`apps/backend/src/rera/`) provides CRUD for RERA records.
- Public view returns RERA information with property details.
- Verification badge indicates RERA-compliant listing.

---

## KYC Compliance (SPDI Rules)

| Requirement | Status |
|-------------|--------|
| Explicit consent before collection | ✓ `consentDpdp` enforced |
| Purpose limitation | ✓ KYC-only usage |
| Data quality | ✓ Validation via class-validator |
| Storage limitation | ✓ Encrypted at rest |
| Disclosure to third parties | ✓ No third-party sharing |
| Grievance mechanism | ✓ Contact + disputes |

---

## Tax Compliance

### TDS (Section 194-IA)
- Property transactions > ₹50L require 1% TDS deduction.
- Documented in payment module; actual TDS filing requires CA integration.

### GST
- Auction platform commission (buyer premium, seller fee) subject to 18% GST.
- GSTIN field available in seller profile.

---

## Recommendations
1. **Consent withdrawal UI** — Add "Delete Account" and "Withdraw DPDP Consent" in buyer/seller profile.
2. **Data retention policy** — Add cron job to purge soft-deleted records after 7 years.
3. **TDS automation** — Integrate with NSDL/TIN for auto-filing.
4. **GST invoicing** — Generate GST-compliant invoices for all platform fees.
5. **RERA API integration** — Connect to state RERA authorities for auto-verification.
6. **DPDP data mapping** — Create formal data flow map (Controller → Processor relationships).
7. **Privacy policy link** — Ensure privacy policy URL is rendered in login/register screens.
