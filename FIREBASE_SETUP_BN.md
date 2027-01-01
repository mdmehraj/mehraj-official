# MEHRAJ OFFICIAL — Firebase সেটআপ (বাংলা)

এই Branch-এ Firebase-এর client data layer এবং প্রাথমিক Firestore rules প্রস্তুত। Firebase Console-এর Web App config এবং Admin UID না পাওয়া পর্যন্ত live database production-এ চালু করা হয়নি।

## ১. Firebase Web App config সংগ্রহ
1. https://console.firebase.google.com/project/mehraj-official/settings/general খুলুন।
2. Your apps অংশে Web App তৈরি/নির্বাচন করুন।
3. SDK setup and configuration থেকে Config নির্বাচন করুন।
4. apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId কপি করুন।
5. firebase-config.example.js কপি করে firebase-config.js নামে স্থানীয় ফাইল বানিয়ে মানগুলো বসান। firebase-config.js Git-এ commit করবেন না।

Firebase Web config browser-এ ব্যবহারের জন্য। Service Account private key, private key JSON, password বা OTP কখনো repository/chat-এ দেবেন না।

## ২. Authentication চালু ও Admin UID সংগ্রহ
1. Firebase Console > Authentication > Get started খুলুন।
2. Sign-in method-এ Email/Password চালু করুন।
3. Users থেকে নিজের Admin user তৈরি করুন।
4. ওই user-এর UID কপি করুন। Admin email/password কাউকে দেবেন না।

## ৩. Firestore rules-এ Owner UID বসানো
1. firestore.rules ফাইলে REPLACE_WITH_OWNER_AUTH_UID খুঁজুন।
2. নিজের Firebase Authentication UID দিয়ে placeholder বদলান।
3. Firebase Console > Firestore Database > Rules-এ সম্পূর্ণ rules বসিয়ে Publish করুন।

UID বসানো ও rules Publish করার আগে Admin write কাজ করবে না। Placeholder অবস্থায় কোনো সাধারণ user-কে owner access দেওয়া হয় না। Customer order create করতে পারবে; customer অন্যের order পড়তে/পরিবর্তন করতে পারবে না। Admin UID ছাড়া product/settings/order management বন্ধ থাকবে।

## ৪. ডেটা কাঠামো
- products/{productId} — name, category, price, stock, image, active
- orders/{orderId} — customerName, customerPhone, customerAddress, items, total, status, createdAt
- settings/store — দোকানের public contact information
- users/{uid} — প্রয়োজনীয় user profile/role তথ্য

Customer phone/address ব্যক্তিগত তথ্য। শুধু অর্ডার পূরণের জন্য প্রয়োজনীয় তথ্য রাখুন এবং অপ্রয়োজনীয়ভাবে শেয়ার করবেন না।

## ৫. Repository-তে যোগ করা ফাইল
- firebase-config.example.js — Web App config template
- firebase-store.js — Firebase Auth এবং Firestore helper functions
- firestore.rules — owner-scoped security rules
- FIREBASE_SETUP_BN.md — এই নির্দেশিকা

## বর্তমান সীমাবদ্ধতা
- বর্তমান index.html এখনো localStorage-ভিত্তিক demo storefront; এটি নিজে থেকে Firebase data layer ব্যবহার করছে না।
- Firebase config এবং owner UID ছাড়া live integration নিরাপদভাবে শেষ করা সম্ভব নয়।
- Admin panel-এর পুরোনো demo password production login নয়। Firebase Authentication UI-তে যুক্ত না করা পর্যন্ত বাস্তব Admin login হয়েছে বলা যাবে না।
- Firebase rules publish, authentication enable এবং বাস্তব browser test এখনও বাকি।