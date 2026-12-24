# BiteCraft Kitchen — Firestore Security Specification

## 1. Data Invariants
1. **Customer Isolation**: A customer can only read, list, create, or update their own `/users/{userId}`, `/users/{userId}/addresses/{addressId}`, `/users/{userId}/favourites/{favId}`, `/orders/{orderId}`, and `/subscriptions/{subscriptionId}`.
2. **Role Integrity**: Self-registered profiles in `/users/{userId}` MUST have `role == 'customer'`. Users cannot modify `role`, `uid`, or `createdAt`, nor write to `/admins/{adminUid}`.
3. **Admin Access Verification**: Admin access checks either an explicit verified email match for the bootstrapped project owner (`request.auth.token.email_verified == true`) OR existence of `/admins/$(request.auth.uid)`.
4. **Menu & Storefront Protection**: Categories, menu items, coupons, and public storefront settings are readable by shoppers but writable only by verified admins.
5. **Inventory & Audit Isolation**: `/inventory/{ingredientId}` is strictly admin-only. `/auditLogs/{logId}` is append-only by admins and immutable (no updates/deletes).
6. **Temporal & Structural Integrity**: Document IDs satisfy `isValidId()`, strings obey explicit `size()` limits matching `firebase-blueprint.json`, lists are strictly bounded, and `createdAt`/`updatedAt` timestamps must match `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Role Escalation Create**: Customer creates `/users/u1` with `{ role: "admin" }`. -> `PERMISSION_DENIED`
2. **Shadow Field Update**: Customer updates `/users/u1` with `{ displayName: "A", isAdmin: true }`. -> `PERMISSION_DENIED`
3. **Cross-User Profile Read**: User `u2` calls `get(/users/u1)`. -> `PERMISSION_DENIED`
4. **Cross-User Address Read**: User `u2` reads `/users/u1/addresses/addr1`. -> `PERMISSION_DENIED`
5. **Unscoped Orders List**: User `u2` queries `/orders` without `where('customerId', '==', 'u2')`. -> `PERMISSION_DENIED`
6. **Spoofed Order Owner**: User `u2` creates `/orders/o1` with `customerId: "u1"`. -> `PERMISSION_DENIED`
7. **Order Status Jump**: Customer updates own order status directly to `"completed"` or `"refunded"`. -> `PERMISSION_DENIED`
8. **Menu Tampering**: Customer updates `/menuItems/m1` with `basePrice: 0.01`. -> `PERMISSION_DENIED`
9. **Inventory Snooping**: Customer reads `/inventory/chicken`. -> `PERMISSION_DENIED`
10. **Audit Log Deletion**: Admin or customer attempts `delete(/auditLogs/log1)`. -> `PERMISSION_DENIED`
11. **Subscription Without Consent**: Customer creates `/subscriptions/s1` with `recurringConsentConfirmed: false`. -> `PERMISSION_DENIED`
12. **Email Spoof Without Verification**: Token with owner email but `email_verified: false` attempts admin write. -> `PERMISSION_DENIED`
