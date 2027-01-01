# MEHRAJ OFFICIAL — Firebase সেটআপ (বাংলা)

এই branch-এ Firebase Authentication-ভিত্তিক Admin dashboard এবং Firestore storefront সংযোগের কোড প্রস্তুত করা হয়েছে। Firebase-এর আসল Web App config, Admin UID এবং Console deployment ছাড়া live service চালু হয়েছে বলা যাবে না।

## ১. Firebase Web App config
1. https://console.firebase.google.com/project/mehraj-official/settings/general খুলুন।
2. Your apps-এ Web App তৈরি/নির্বাচন করুন।
3. SDK setup and configuration > Config থেকে apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId নিন।
4. Repository-র firebase-config.example.js কপি করে firebase-config.js নামে ফাইল বানান এবং আসল config বসান।
5. firebase-config.js শুধু আপনার স্থানীয় working copy-তে রাখুন; GitHub-এ commit করবেন না। .gitignore-এ এটি বাদ আছে।

Firebase Web config browser app-এ ব্যবহারের জন্য। Service Account private key, Admin SDK JSON, password বা OTP কখনো repository/chat-এ দেবেন না।

## ২. Admin Authentication
1. Firebase Console > Authentication > Get started খুলুন।
2. Sign-in method থেকে Email/Password চালু করুন।
3. Users থেকে নিজের Admin user তৈরি করুন।
4. ওই user-এর UID কপি করুন। Password কাউকে দেবেন না।

## ৩. Firestore database ও Rules
1. Firebase Console > Firestore Database-এ database তৈরি করুন (যদি এখনো তৈরি না থাকে)।
2. firestore.rules ফাইলের REPLACE_WITH_OWNER_AUTH_UID placeholder-টি Admin user-এর UID দিয়ে বদলান।
3. Firestore Database > Rules-এ সম্পূর্ণ ফাইলটি paste করে Publish করুন।
4. Rules publish-এর আগে Admin write কাজ করবে না।

Public storefront শুধু active==true products query করে। Admin dashboard-এ সব পণ্য দেখা/সম্পাদনা করতে Firebase Authentication owner UID লাগবে। Store settings-এ রাখা contact information public read হিসেবে বিবেচিত হবে।

## ৪. ওয়েবসাইট চালানো ও পরীক্ষা
- index.html: storefront; Firebase থেকে active products এবং public store settings পড়বে। Checkout order Firestore-এ লিখতে চেষ্টা করবে, তারপর WhatsApp message খুলবে (WhatsApp নম্বর থাকলে)।
- admin.html: Firebase Email/Password login; product CRUD, order list/status, store settings।
- Local file হিসেবে সরাসরি file:// থেকে নয়, localhost বা HTTPS static hosting-এ চালান, যাতে ES modules ঠিকমতো কাজ করে।
- GitHub Pages-এ deploy করতে repository Settings > Pages থেকে main branch/root নির্বাচন করতে হবে। feature branch merge না হওয়া পর্যন্ত main-এর live site বদলাবে না।

## ৫. Firestore data structure
- products/{productId}: name, category, price, stock, image, emoji, description, active, createdAt
- orders/{orderId}: customerName, customerPhone, customerAddress, items, total, status, createdAt
- settings/store: name, whatsapp, phone, email, address
- users/{uid}: কেবল ভবিষ্যতে প্রয়োজন হলে profile data

## ৬. গুরুত্বপূর্ণ নিরাপত্তা ও বাণিজ্যিক সীমাবদ্ধতা
- Browser থেকে সরাসরি Firestore-এ customer order লেখা হচ্ছে। Rules basic field validation করে এবং item list-এর প্রথম entry পরীক্ষা করে; সব item, browser-এ পাঠানো price/total server-side product price দিয়ে পুনরায় যাচাই করে না; inventory atomically reserve/deduct-ও করে না। তাই payment নেওয়া, stock নিশ্চিত করা বা automatic fulfillment-এর আগে trusted Cloud Function/সার্ভার checkout যোগ করা আবশ্যক।
- Public order create endpoint spam-এর ঝুঁকিতে থাকতে পারে। Production-এ rate limiting/App Check এবং server-side validation দরকার।
- Admin UID placeholder বদলানো ও rules Publish না করলে owner access কাজ করবে না।
- Customer phone/address ব্যক্তিগত তথ্য; অর্ডার পূরণে প্রয়োজনীয় সময়ের বেশি রাখবেন না।
- Sample/demo পণ্য ও দাম বাস্তব inventory হিসেবে ধরে নেবেন না।

## বর্তমান অবস্থা
Code branch-এ প্রস্তুত; Firebase config, Admin UID, Authentication, Firestore rules publish এবং browser end-to-end test ব্যবহারকারীর Firebase Console-এ সম্পন্ন করতে হবে।