# MEHRAJ OFFICIAL

বাংলা ভাষাভিত্তিক অনলাইন শপের প্রাথমিক ওয়েবসাইট। বর্তমানে এটি একটি static front-end demo; পণ্য, wishlist ও shop settings ব্রাউজারের `localStorage`-এ থাকে।

## Live preview / repository
- Repository: https://github.com/mdmehraj/mehraj-official
- Development branch: `feature/firebase-store-foundation`
- Main entry: `index.html`

## বর্তমান সুবিধা
- মোবাইল ও ডেস্কটপ উপযোগী storefront
- পণ্য ক্যাটাগরি, সার্চ ও দাম অনুযায়ী সাজানো
- Demo cart ও wishlist
- WhatsApp order message তৈরি
- Demo admin panel থেকে পণ্য ও দোকানের যোগাযোগের তথ্য সম্পাদনা
- JSON backup ও restore

## গুরুত্বপূর্ণ সীমাবদ্ধতা
- এখনো Firebase database-এর সঙ্গে সংযুক্ত নয়।
- Browser localStorage কেবল ওই browser/device-এ থাকে; অন্য ডিভাইসে sync হয় না।
- Admin panel-এর demo password client-side code-এ আছে। এটি নিরাপদ login নয় এবং production-এ ব্যবহার করা যাবে না।
- WhatsApp order message পাঠাতে গ্রাহককে WhatsApp-এ নিজে send করতে হয়; এটি server-side order record নয়।
- Sample products ও দাম ডেমো কনটেন্ট; বিক্রির আগে যাচাই/পরিবর্তন করুন।

## Firebase কাজের অবস্থা
Firebase সংযোগের প্রস্তুতির ফাইল যোগ করা হয়েছে:
- `firebase-config.example.js` — Web App config template
- `firebase-store.js` — Firebase Authentication ও Firestore data helper functions
- `firestore.rules` — owner UID-ভিত্তিক access rules; deploy-এর আগে placeholder বদলাতে হবে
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
- This dashboard uses `firebase-store.js`; it is not usable until the local `firebase-config.js` is created, Email/Password Authentication is enabled, and the owner UID placeholder in Firestore rules is replaced and published.
- The public storefront `index.html` is still the localStorage demo and is not yet reading/writing Firebase products or creating Firestore orders. Do not treat it as a production checkout.
