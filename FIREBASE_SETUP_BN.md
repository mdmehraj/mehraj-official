# MEHRAJ OFFICIAL — Firebase সেটআপ (বাংলা)

এই branch-এ Firebase Authentication, Firestore storefront, Admin dashboard, এবং Firebase Storage product image upload-এর client code আছে। Firebase project config, Admin UID, Rules publish ও বাস্তব browser test না হওয়া পর্যন্ত live service চালু হয়েছে বলা যাবে না।

## ১. Firebase Web App config
1. https://console.firebase.google.com/project/mehraj-official/settings/general খুলুন।
2. Your apps-এ Web App তৈরি/নির্বাচন করুন।
3. SDK setup and configuration > Config থেকে apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId নিন।
4. Repository-র firebase-config.example.js কপি করে firebase-config.js নামে ফাইল বানান এবং আসল config বসান।
5. firebase-config.js স্থানীয় working copy-তে রাখুন; GitHub-এ commit করবেন না। .gitignore-এ এটি বাদ আছে।

Firebase Web config browser app-এ ব্যবহারের জন্য; এটি password নয়। Service Account private key, Admin SDK JSON, password বা OTP কখনো repository/chat-এ দেবেন না।

## ২. Firebase services চালু
1. Authentication > Get started > Sign-in method-এ Email/Password enable করুন।
2. Authentication > Users থেকে নিজের Admin user তৈরি করুন; UID কপি করুন।
3. Firestore Database তৈরি করুন।
4. Storage > Get started দিয়ে Firebase Storage bucket তৈরি করুন।

## ৩. Firestore ও Storage rules
1. firestore.rules এবং storage.rules—দুই ফাইলে REPLACE_WITH_OWNER_AUTH_UID placeholder-টি Admin UID দিয়ে বদলান।
2. Firestore Database > Rules-এ firestore.rules paste করে Publish করুন।
3. Storage > Rules-এ storage.rules paste করে Publish করুন।
4. Owner UID বসানো ও rules publish না করলে Admin product/order/settings operation এবং product image upload কাজ করবে না।

Rules public visitor-কে active product ও settings/store পড়তে দেয়। Customer order create করার সময় product ID, active status, listed price এবং বর্তমান stock-এর বিরুদ্ধে item যাচাই করে। Admin-only operations-এ owner UID প্রয়োজন।

## ৪. চালানো ও পরীক্ষা
- index.html: active product ও public shop settings Firestore থেকে পড়ে; checkout order create করার চেষ্টা করে।
- admin.html: Firebase Email/Password login, product create/edit/delete, order status, shop settings এবং JPG/PNG/WebP product image upload (সর্বোচ্চ 5 MB)।
- Local file হিসেবে file:// থেকে নয়; localhost বা HTTPS hosting-এ চালান।
- GitHub Pages deploy করতে Settings > Pages-এ main/root নির্বাচন করতে হয়। এই feature branch merge না হওয়া পর্যন্ত main-এর live site বদলাবে না।
- Firebase Hosting ব্যবহার করলে Firebase CLI দিয়ে project initialize করে `firebase deploy` চালাতে হবে; আগে config ও UID বসান এবং rules deploy করুন।

## ৫. Data collections
- products/{productId}: name, category, price, stock, image, emoji, description, active, createdAt
- orders/{orderId}: customerName, customerPhone, customerAddress, items, total, status, createdAt
- settings/store: name, whatsapp, phone, email, address

## ৬. নিরাপত্তা ও production সীমাবদ্ধতা
- Firestore rules item-এর product existence, active flag, price, available stock, quantity, এবং মোট হিসাব পরীক্ষা করে। এক অর্ডারে সর্বোচ্চ 5টি distinct item রাখা হয়েছে।
- Firestore rules প্রতিটি order item-এর product ID, active flag, listed price, stock limit, unique product ID এবং মোট হিসাব যাচাই করে। তবে এটি stock reserve/deduct করে না; একই সময়ে একাধিক অর্ডার এলে oversell হতে পারে। Real sales/payment-এর আগে trusted Cloud Function/সার্ভার checkout-এ transaction দিয়ে stock reserve/deduct যোগ করতে হবে।
- Public order creation-এ spam/abuse ঠেকাতে Firebase App Check, rate limiting এবং server-side validation যোগ করুন।
- Product image Storage path owner UID-তে সীমাবদ্ধ; public image read enabled, কারণ storefront-এ ছবি দেখাতে হয়। Client upload-এ সর্বোচ্চ 5 MB; Storage rules-এ 5 MB-এর কম ফাইল অনুমোদিত।
- Customer phone/address ব্যক্তিগত তথ্য। Privacy notice দেখুন; অপ্রয়োজনীয়ভাবে তথ্য সংরক্ষণ/শেয়ার করবেন না।
- Demo sample data বাস্তব inventory বা confirmed price নয়।

## বর্তমান অবস্থা
Code branch-এ প্রস্তুত। Firebase Web config, Admin user/UID, Firestore ও Storage rules publish, এবং browser end-to-end test এখনো Firebase project owner-এর Console-এ করতে হবে।