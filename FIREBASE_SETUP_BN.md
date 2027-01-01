# MEHRAJ OFFICIAL — Firebase সেটআপ

এই Branch-এ Firebase সংযোগের প্রস্তুতি রাখা হয়েছে। Firebase Web App-এর আসল config না পাওয়া পর্যন্ত ওয়েবসাইটে live database চালু করা হয়নি।

## ১. Firebase Web App config সংগ্রহ

1. https://console.firebase.google.com/project/mehraj-official/settings/general খুলুন।
2. নিচে **Your apps** অংশে Web App (</>) তৈরি/নির্বাচন করুন।
3. **SDK setup and configuration** থেকে **Config** নির্বাচন করুন।
4. `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId` কপি করুন।
5. এই মানগুলো `firebase-config.example.js`-এর নির্দেশনা অনুযায়ী `firebase-config.js`-এ বসাতে হবে।

Firebase Web config browser-এ ব্যবহারের জন্য; কিন্তু Service Account private key, private key JSON, password বা OTP কখনো শেয়ার করবেন না।

## ২. Authentication

Firebase Console > Authentication > Get started থেকে Email/Password sign-in চালু করতে হবে। Admin access শুধু যাচাইকৃত owner UID দিয়ে সীমাবদ্ধ করা হবে। Client-side password দিয়ে admin panel নিরাপদ হয় না।

## ৩. Firestore নিরাপত্তা

এই Branch-এর `firestore.rules` ডিফল্টভাবে সব read/write বন্ধ রাখে। Auth ও owner UID যাচাই করে collection-specific rules তৈরি না করা পর্যন্ত এটি ইচ্ছাকৃতভাবে বন্ধ থাকবে।

আগে দেওয়া `request.auth != null`-ভিত্তিক নিয়মটি production-এর জন্য যথেষ্ট নয়, কারণ যেকোনো authenticated user সব document পড়তে/লিখতে পারত।

## ৪. প্রস্তাবিত ডেটা কাঠামো

- `products/{productId}` — পণ্যের নাম, category, price, stock, image URL, active status
- `orders/{orderId}` — customer, items, total, status, createdAt
- `settings/store` — দোকানের public contact information
- `users/{uid}` — কেবল প্রয়োজনীয় user profile/role তথ্য

Customer phone/address শুধু প্রয়োজন অনুযায়ী সংরক্ষণ করতে হবে এবং access rules দিয়ে সীমাবদ্ধ রাখতে হবে।

## বর্তমান অবস্থা

- Existing `index.html` এখনো browser localStorage-ভিত্তিক demo।
- Firebase config ও Authentication সেটআপ না হওয়া পর্যন্ত কোনো real order বা customer data Firestore-এ লেখা হবে না।
- এই কাজটি আলাদা `feature/firebase-store-foundation` Branch-এ হচ্ছে; `main` Branch অপরিবর্তিত।
