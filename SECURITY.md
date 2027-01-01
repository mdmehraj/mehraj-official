# MEHRAJ OFFICIAL — Security notes

## Current architecture and limitations
- The public storefront redirects its Admin link to `admin.html`; admin operations use Firebase Authentication. Do not add client-side passwords as an access-control mechanism.
- Firebase Firestore rules allow public reads of active products and the public store settings document, allow pending customer order creation after field/product/price/stock/total checks, and restrict product/settings/order management to the configured owner UID.
- Storage product images are publicly readable so the storefront can display them; uploads and deletes are restricted to the authenticated owner UID and image type/size checks.
- Firestore rules currently check available stock when an order is submitted but do not reserve or decrement stock. Simultaneous orders can oversell.
- Client-side validation is only a usability safeguard. Security rules provide the current database-side checks, but authoritative checkout and inventory transactions should move to a trusted server/Cloud Function before real sales or payment processing.
- Public order creation can be abused for spam. Add Firebase App Check and suitable server-side abuse/rate controls before production.

## Before launch
1. Enable Firebase Email/Password Authentication and create the shop owner's account.
2. Replace the owner UID placeholder in both Firestore and Storage rules with the verified Firebase Authentication UID; publish and test both rulesets.
3. Register the Firebase Web App and configure the local `firebase-config.js`; do not commit this file.
4. Test public reads, unauthenticated admin writes, non-owner writes, invalid order payloads, and image upload restrictions with the Firebase Emulator Suite or Rules Playground.
5. Implement trusted server-side price calculation, unique product validation, and transactional stock reservation/decrement before accepting real orders or payments.
6. Enable App Check, abuse/rate protections, and appropriate account security (strong unique password and MFA where available).
7. Collect only customer data needed for fulfilment; restrict access and define retention/deletion procedures.

## Credential handling
Never commit service-account JSON, Admin SDK private keys, passwords, OTPs, or customer exports. Firebase browser configuration is not a service-account secret, but should still be kept separate from private credentials.

## Reporting
Do not publish sensitive customer data or exploit details in public GitHub issues. Contact the repository owner privately.
