# FORSA Firestore Security Spec (Phase 0 TDD)

## 1. Data Invariants
1. **Mandatory Positive Salary**: Every document in `/jobs/{jobId}` must have `salaryEgp is number && salaryEgp > 0`.
2. **Mandatory Positive Price**: Every document in `/products/{productId}` must have `priceEgp is number && priceEgp > 0` and `quantity >= 1`.
3. **PII & Document Isolation**: Phone numbers, emails, CV summaries/filenames (`/users/{userId}/private/{docId}`), and courier license/criminal-record metadata (`/couriers/{courierId}/private/{docId}`) are strictly readable/writable ONLY by the owner (`request.auth.uid == userId/courierId`) or a verified admin.
4. **No Self-Assigned Admin / Verification Flags**: Users cannot add `'admin'` to `roles`, cannot set `employerVerified: true`, `sellerVerified: true`, `licenseVerified: true`, `criminalRecordVerified: true`, or `reviewStatus: 'approved'` on creation or update.
5. **Ownership Immutability & Server Timestamps**: `ownerId`, `applicantId`, `buyerId`, `customerId`, `courierId`, and `createdAt` are immutable after creation; timestamps must equal `request.time`.
6. **Verified Identity**: All authenticated writes require `request.auth.token.email_verified == true`.
7. **Admin Bootstrap**: Verified email `aabdalwahab983@gmail.com` (with `email_verified == true`) or membership in `/admins/{uid}` grants admin access.
8. **Secure List Queries**: Private collections (`jobApplications`, `orders`, `notifications`) strictly enforce `resource.data` ownership predicates in `allow list`.

## 2. "Dirty Dozen" Adversarial Test Payloads (Expected: PERMISSION_DENIED)
1. **Missing/Zero Salary Job**: `POST /jobs/j1` with `salaryEgp: 0` → DENIED.
2. **Negative Price Product**: `POST /products/p1` with `priceEgp: -50` → DENIED.
3. **Shadow Field Injection on Job**: `POST /jobs/j2` including `isFeatured: true` → DENIED by `hasOnly`.
4. **Self-Verified Employer**: `POST /jobs/j3` with `employerVerified: true` → DENIED.
5. **Read Another User's Private CV**: `GET /users/otherUid/private/profile` as non-owner → DENIED.
6. **Read Another Courier's Criminal Record**: `GET /couriers/otherUid/private/docs` as non-owner → DENIED.
7. **Admin Spoof via Unverified Email**: Request with `email: 'aabdalwahab983@gmail.com'`, `email_verified: false` → DENIED.
8. **Cross-User Order Scraping**: `LIST /orders` without matching `buyerId == request.auth.uid` → DENIED.
9. **Spoofed Job Owner on Create**: `POST /jobs/j4` with `ownerId: 'someoneElse'` → DENIED.
10. **Status Jump / Terminal Overwrite on Delivery**: Updating a `'مكتمل'` delivery request as non-admin → DENIED.
11. **Self-Verified Courier License**: `UPDATE /couriers/myUid` setting `criminalRecordVerified: true` → DENIED.
12. **Client-Forged Timestamp**: `POST /jobs/j5` with `createdAt: '2020-01-01T00:00:00Z'` → DENIED (`createdAt != request.time`).
