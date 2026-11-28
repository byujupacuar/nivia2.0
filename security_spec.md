# Nivia Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership**: Every document inside `/users/{userId}/...` belongs exclusively to `userId == request.auth.uid`, with verified identity (`request.auth.token.email_verified == true`).
2. **Schema Purity**: Every document contains only its allowlisted fields (`keys().hasAll(...) && keys().hasOnly(...)`). Shadow/ghost fields are unconditionally rejected.
3. **Referential Integrity**: Every `LoanPayment` in `/users/{userId}/loanPayments/{paymentId}` must reference an existing or batch-created parent `Loan` at `/users/{userId}/loans/{loanId}`.
4. **Temporal & Identity Immutability**: `id`, `userId`, and `createdAt` must match `request.time` / path `docId` on creation and cannot be altered on update; `updatedAt` must always equal `request.time`.
5. **Bounded Inputs**: All string IDs match `^[a-zA-Z0-9_\-]+$` (`1..128` chars), names/titles/notes enforce exact `maxLength` bounds, and monetary amounts/timestamps satisfy non-negative or positive numeric checks.

## 2. "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. **Cross-User Identity Spoofing**: Authenticated user A (`uid_A`) creates `/users/uid_B/accounts/acc_1` with `userId: "uid_A"`.
2. **UID Field Forgery**: User A writes `/users/uid_A/accounts/acc_1` with `userId: "uid_B"`.
3. **Unverified Email Bypass**: User with `email_verified: false` attempts read or write on `/users/uid_A/transactions/tx_1`.
4. **Shadow Field Injection**: User A writes `/users/uid_A/transactions/tx_1` adding `"isAdmin": true` or `"ghostField": "x"`.
5. **ID Poisoning**: User A writes `/users/uid_A/categories/bad..id!` or a 500-character document ID.
6. **Oversized String Exhaustion**: User A writes `/users/uid_A/transactions/tx_1` with `notes` of 10,000 characters (`> 500`) or `title` of 500 characters (`> 150`).
7. **Value Poisoning on Update**: User A updates a transaction changing `amount` to `"100"` (string) or `-50` (`<= 0`).
8. **Immutable `createdAt` / `userId` Mutation**: User A updates `/users/uid_A/loans/loan_1` attempting to backdate `createdAt` or reassign `userId`.
9. **Client Timestamp Forgery**: User A creates `/users/uid_A/accounts/acc_1` with `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()`.
10. **Orphaned LoanPayment**: User A creates `/users/uid_A/loanPayments/pay_1` referencing nonexistent `loanId: "nonexistent_loan"`.
11. **Invalid Enum Injection**: User A creates `/users/uid_A/accounts/acc_1` with `accountType: "CRYPTO_ADMIN"`.
12. **Unscoped List Query**: User A attempts `getDocs(collection(db, 'users/uid_B/transactions'))` or queries without `where('userId', '==', auth.uid)`.
