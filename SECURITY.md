# Security notes — MEHRAJ OFFICIAL

## Current demo is not production-secure
The current `index.html` contains a client-side demo admin password. Anyone who can inspect the page source can discover it. Do not use this panel to protect real business data or customer information.

## Firestore rules
This branch includes deny-by-default Firestore rules. This intentionally blocks all reads and writes until Firebase Authentication and collection-specific authorization rules are configured.

Do not use a blanket rule such as `allow read, write: if request.auth != null;` for all documents. That would allow any signed-in user to access all matched documents.

## Before launch
1. Enable Firebase Authentication.
2. Establish the shop owner's verified Firebase UID.
3. Add narrowly scoped rules for products, orders, settings, and user profiles.
4. Ensure customers can only access their own order/profile records where applicable.
5. Validate input and stock/price values on a trusted backend before accepting orders or payments.
6. Never commit service-account private keys, passwords, OTPs, or customer exports.
7. Test rules with the Firebase Emulator or Rules Playground.

## Reporting
Do not publish sensitive customer data in GitHub issues. Remove exposed credentials immediately and rotate/revoke them.
