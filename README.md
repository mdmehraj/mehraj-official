# MEHRAJ OFFICIAL

বাংলা ভাষাভিত্তিক MEHRAJ OFFICIAL অনলাইন শপ। Storefront-এর demo fallback এবং Firebase-connected catalogue/order integration—দুই ব্যবস্থাই রাখা হয়েছে; Firebase config ও security rules সম্পূর্ণ না হলে live checkout চালু হবে না।

## Live preview / repository
- Repository: https://github.com/mdmehraj/mehraj-official
- Primary branch: `main`
- Firebase storefront and security hardening: [Pull Request #7](https://github.com/mdmehraj/mehraj-official/pull/7) (merged)
- Main entry: `index.html`

## শাখা ব্যবস্থাপনা
- Admin Dashboard-এর `শাখা ব্যবস্থাপনা` ট্যাব থেকে শাখা যোগ, সম্পাদনা, সক্রিয়/বন্ধ ও মুছে ফেলা যায়।
- সক্রিয় শাখাগুলো storefront-এর `শাখাসমূহ` অংশে প্রকাশিত হয়; নিষ্ক্রিয় শাখা সাধারণ ক্রেতারা দেখতে পান না।
- শাখার তথ্য Firestore `branches` collection-এ রাখা হয়; owner-only writes এবং field validation Firestore Rules দ্বারা প্রয়োগ করা হয়।
- নতুন rules চালুর আগে Firebase Console-এ `firestore.rules` প্রকাশ করতে হবে।

## বর্তমান সুবিধা
- মোবাইল ও ডেস্কটপ উপযোগী storefront
- পণ্য ক্যাটাগরি, সার্চ ও দাম অনুযায়ী সাজানো
- Firebase সংযুক্ত থাকলে active product catalogue, cart ও wishlist
- Firestore order submission ও optional WhatsApp message
- Firebase Admin dashboard থেকে পণ্য, অর্ডার ও দোকানের তথ্য পরিচালনা
- Product image upload (JPG/PNG/WebP, সর্বোচ্চ 5 MB)

## গুরুত্বপূর্ণ সীমাবদ্ধতা
- Firebase সংযোগের client code যোগ করা হয়েছে; GitHub Actions static checks pass করেছে, তবে live use-এর জন্য Console setup ও end-to-end test বাকি।
- Firebase সংযোগ ব্যর্থ হলে storefront demo fallback দেখায়; fallback data অন্য ডিভাইসে sync হয় না।
- Admin panel Firebase Authentication ব্যবহার করে; Firebase config ও owner UID setup ছাড়া login/write কাজ করবে না।
- Firebase সংযোগ ও rules ঠিক থাকলে checkout pending Firestore order তৈরি করে; WhatsApp message আলাদাভাবে খুলতে পারে। এটি payment নয়।
- Sample products ও দাম ডেমো কনটেন্ট; বিক্রির আগে যাচাই/পরিবর্তন করুন।

## Firebase কাজের অবস্থা
Firebase সংযোগের প্রস্তুতির ফাইল যোগ করা হয়েছে:
- `firebase-config.example.js` — Web App config template
- `firebase-store.js` — Firebase Authentication ও Firestore data helper functions
- `firestore.rules` ও `storage.rules` — নির্দিষ্ট owner UID-ভিত্তিক access rules; Firebase Console-এ UID যাচাই করে rules publish করতে হবে
- `FIREBASE_SETUP_BN.md` — বাংলা সেটআপ ও rules deploy নির্দেশিকা

Firebase config, Authentication এবং owner UID যাচাই সম্পন্ন না হওয়া পর্যন্ত Firestore-এ live customer/order data রাখা হবে না। Firebase সেটআপের ধাপ `FIREBASE_SETUP_BN.md`-এ দেখুন।

## স্থানীয় config ফাইল
Firebase config বসালে `firebase-config.js` নামে ফাইল তৈরি করুন। এটি Git-এ commit করবেন না। `.gitignore`-এ ফাইলটি বাদ রাখা হয়েছে।

## নিরাপত্তা
Production চালুর আগে `SECURITY.md` এবং Firestore rules পর্যালোচনা করুন। কোনো Service Account private key, password বা OTP repository-তে যোগ করবেন না।

## Firebase Admin dashboard
- Open `admin.html` for the Firebase Authentication-protected admin dashboard.
- The storefront Admin link opens `admin.html`.
- Admin can add/edit/delete products, view orders, update order status, and edit store contact settings after Firebase is configured and rules are deployed.
- This dashboard uses `firebase-store.js`; it is not usable until the local `firebase-config.js` is created, Email/Password Authentication is enabled, and the owner UID in Firestore and Storage rules is verified and both rulesets are published.
- The public storefront `index.html` attempts to read active products/settings from Firebase and submit pending orders. It falls back to demo mode if Firebase config/connection is unavailable; do not treat fallback mode as a production checkout.

## Firebase-connected storefront and admin
- `index.html` loads active products and public shop settings from Firestore; checkout submits a pending order and can open WhatsApp when configured.
- `admin.html` uses Firebase Authentication and provides product CRUD, order status management, store settings, and image upload.
- `firebase-store.js` contains the shared Firebase Auth/Firestore client functions.
- `firestore.rules` and `storage.rules` include the configured owner UID. Verify it against Firebase Authentication and publish both rulesets in the Firebase Console before testing admin writes.
- Setup steps and important production limitations are documented in `FIREBASE_SETUP_BN.md`.

## Not production-ready until
1. The owner creates local `firebase-config.js` from the example; do not commit it.
2. Email/Password Auth is enabled and the owner account is created.
3. The real owner UID is placed in Firestore rules and rules are published.
4. Storefront and Admin are tested on HTTPS/localhost against the intended Firebase project.
5. A Firebase App Check is registered/enforced, and trusted server/Cloud Function validates prices and stock before real payments/orders.

Customer pages: `privacy.html` and `terms.html`. Deployment guide: `FIREBASE_SETUP_BN.md`.
