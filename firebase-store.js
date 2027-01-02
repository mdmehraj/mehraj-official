// MEHRAJ OFFICIAL — Firebase client data layer
// Requires firebase-config.js (copy from firebase-config.example.js).
// Never add a service-account key or admin credential to this browser app.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, setPersistence, browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  getFirestore, collection, doc, getDocs, getDoc, setDoc, addDoc,
  updateDoc, deleteDoc, query, orderBy, where, serverTimestamp, runTransaction
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js";
import { initializeAppCheck, ReCaptchaV3Provider } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app-check.js";

const OWNER_UID = "2IPQ3nrCXwa8kso4lTmSK47pduK2";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
if (firebaseConfig.appCheckSiteKey && !firebaseConfig.appCheckSiteKey.startsWith("YOUR_")) {
  initializeAppCheck(app, { provider: new ReCaptchaV3Provider(firebaseConfig.appCheckSiteKey), isTokenAutoRefreshEnabled: true });
}

// Keep admin identity in Firebase Authentication; never trust a client-side password.
export function watchAuth(callback) {
  return onAuthStateChanged(auth, user => {
    if (user && user.uid !== OWNER_UID) {
      signOut(auth).finally(() => callback(null));
      return;
    }
    callback(user);
  });
}
export async function adminLogin(email, password) {
  await setPersistence(auth, browserSessionPersistence);
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  if (result.user.uid !== OWNER_UID) {
    await signOut(auth);
    throw new Error("এই Firebase অ্যাকাউন্টটি MEHRAJ OFFICIAL-এর অনুমোদিত Admin নয়।");
  }
  return result.user;
}
export async function adminLogout() {
  await signOut(auth);
}
function requireAdmin() {
  const user = auth.currentUser;
  if (!user) throw new Error("প্রথমে Admin হিসেবে লগইন করুন।");
  if (user.uid !== OWNER_UID) throw new Error("এই অ্যাকাউন্টের Admin অনুমতি নেই।");
  return user;
}

// Public storefront: query only active products to match the Firestore read rule.
export async function listPublicProducts() {
  const snap = await getDocs(query(
    collection(db, "products"),
    where("active", "==", true)
  ));
  return snap.docs
    .map(item => ({ id: item.id, ...item.data() }))
    .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
}

// Public directory of active physical pickup locations.
export async function listPublicLocations() {
  const snap = await getDocs(query(collection(db, "locations"), where("active", "==", true)));
  return snap.docs.map(item => ({ id: item.id, ...item.data() }))
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
}
export async function listLocations() {
  requireAdmin();
  const snap = await getDocs(query(collection(db, "locations"), orderBy("name", "asc")));
  return snap.docs.map(item => ({ id: item.id, ...item.data() }));
}
export async function saveLocation(location) {
  requireAdmin();
  const { id, ...data } = location;
  const name = String(data.name || "").trim();
  const address = String(data.address || "").trim();
  const phone = String(data.phone || "").trim();
  const hours = String(data.hours || "").trim();
  const description = String(data.description || "").trim();
  if (!name || name.length > 120 || !address || address.length > 250) throw new Error("প্রতিষ্ঠানের নাম ও পূর্ণ ঠিকানা দিন।");
  if (phone.length > 30 || hours.length > 100 || description.length > 250) throw new Error("ফোন, সময় বা বিবরণ নির্ধারিত সীমা ছাড়িয়েছে।");
  const payload = { name, address, phone, hours, description, active: data.active === true, updatedAt: serverTimestamp() };
  if (id) { await updateDoc(doc(db, "locations", String(id)), payload); return id; }
  const ref = await addDoc(collection(db, "locations"), { ...payload, createdAt: serverTimestamp() });
  return ref.id;
}
export async function removeLocation(id) {
  requireAdmin();
  await deleteDoc(doc(db, "locations", String(id)));
}

// Admin: authenticated owner can see all products, including inactive ones.
export async function listProducts() {
  requireAdmin();
  const snap = await getDocs(query(collection(db, "products"), orderBy("createdAt", "desc")));
  return snap.docs.map(item => ({ id: item.id, ...item.data() }));
}
export async function saveProduct(product) {
  requireAdmin();
  const { id, ...data } = product;
  const name = String(data.name || "").trim();
  const category = String(data.category || "").trim();
  const price = Number(data.price);
  const stock = Number(data.stock);
  const image = String(data.image || "").trim();
  const emoji = String(data.emoji || "🛍️");
  const description = String(data.description || "").trim();
  if (!name || name.length > 120 || !category || category.length > 60) throw new Error("পণ্যের নাম ও ক্যাটাগরি সঠিকভাবে দিন।");
  if (!Number.isSafeInteger(price) || price < 0 || !Number.isSafeInteger(stock) || stock < 0) throw new Error("দাম ও স্টক শূন্য বা তার বেশি পূর্ণসংখ্যা হতে হবে।");
  if (image) {
    let parsed;
    try { parsed = new URL(image); } catch { throw new Error("ছবির URL সঠিক নয়।"); }
    if (parsed.protocol !== "https:") throw new Error("ছবির URL অবশ্যই HTTPS হতে হবে।");
  }
  if (emoji.length > 8 || description.length > 250) throw new Error("ইমোজি বা বর্ণনা নির্ধারিত সীমা ছাড়িয়েছে।");
  const payload = { name, category, price, stock, image, emoji, description, active: data.active === true, updatedAt: serverTimestamp() };
  if (id) {
    await updateDoc(doc(db, "products", String(id)), payload);
    return id;
  }
  const ref = await addDoc(collection(db, "products"), { ...payload, createdAt: serverTimestamp() });
  return ref.id;
}
export async function uploadProductImage(file) {
  requireAdmin();
  if (!file || !file.type || !file.type.startsWith("image/")) throw new Error("একটি image file নির্বাচন করুন।");
  if (file.size >= 5 * 1024 * 1024) throw new Error("ছবির আকার সর্বোচ্চ 5 MB হতে পারবে।");
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) throw new Error("শুধু JPG, PNG অথবা WebP ছবি গ্রহণযোগ্য।");
  const safeName = String(file.name || "product-image").replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
  const path = `product-images/${auth.currentUser.uid}/${Date.now()}-${safeName}`;
  const ref = storageRef(storage, path);
  await uploadBytes(ref, file, { contentType: file.type });
  return await getDownloadURL(ref);
}
export async function removeProduct(id) {
  requireAdmin();
  await deleteDoc(doc(db, "products", String(id)));
}

// Customer order creation can be enabled only after rules validate the allowed fields.
export async function createOrder(order) {
  const customerName = String(order.customerName || "").trim();
  const customerPhone = String(order.customerPhone || "").trim();
  const customerAddress = String(order.customerAddress || "").trim();
  if (!Array.isArray(order.items) || order.items.length < 1 || order.items.length > 5) {
    throw new Error("একটি অর্ডারে ১ থেকে ৫টি পণ্য রাখা যাবে।");
  }
  const items = order.items.map(item => ({
    productId: String(item.productId || ""),
    name: String(item.name || "").trim().slice(0, 120),
    price: Number(item.price),
    quantity: Number(item.quantity)
  }));
  const total = Number(order.total);
  if (!customerName || customerName.length > 100) throw new Error("সঠিক নাম দিন।");
  if (!customerPhone || customerPhone.length > 30) throw new Error("সঠিক ফোন নম্বর দিন।");
  if (!customerAddress || customerAddress.length > 500) throw new Error("সঠিক ঠিকানা দিন।");
  if (items.some(i => !i.productId || !i.name || !Number.isFinite(i.price) || i.price < 0 || !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 99)) {
    throw new Error("অর্ডারের পণ্যতথ্য সঠিক নয়।");
  }
  if (new Set(items.map(i => i.productId)).size !== items.length) {
    throw new Error("একই পণ্য একাধিকবার যোগ করবেন না; পরিমাণ পরিবর্তন করুন।");
  }
  const calculatedTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (!Number.isFinite(total) || total < 0 || Math.abs(total - calculatedTotal) > 0.01) {
    throw new Error("অর্ডারের মোট মূল্য পণ্যের হিসাবের সঙ্গে মিলছে না।");
  }
  const fulfillmentMode = order.fulfillmentMode === "pickup" ? "pickup" : "delivery";
  const payload = { customerName, customerPhone, customerAddress, items, total, fulfillmentMode, status: "pending", createdAt: serverTimestamp() };
  if (fulfillmentMode === "pickup") {
    const locationId = String(order.locationId || "");
    const locationName = String(order.locationName || "").trim();
    if (!locationId || !locationName || locationName.length > 120) throw new Error("পণ্য সংগ্রহের প্রতিষ্ঠান নির্বাচন করুন।");
    payload.locationId = locationId;
    payload.locationName = locationName;
  }
  const ref = await addDoc(collection(db, "orders"), payload);
  return ref.id;
}
export async function listOrders() {
  requireAdmin();
  const snap = await getDocs(query(collection(db, "orders"), orderBy("createdAt", "desc")));
  return snap.docs.map(item => ({ id: item.id, ...item.data() }));
}
export async function setOrderStatus(id, status) {
  requireAdmin();
  const allowed = ["pending", "confirmed", "processing", "shipped", "completed", "cancelled"];
  if (!allowed.includes(status)) throw new Error("অবৈধ order status");
  const orderRef = doc(db, "orders", String(id));
  const transitions = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["completed"],
    completed: [],
    cancelled: []
  };
  await runTransaction(db, async transaction => {
    const orderSnap = await transaction.get(orderRef);
    if (!orderSnap.exists()) throw new Error("অর্ডারটি পাওয়া যায়নি।");
    const order = orderSnap.data();
    const previous = order.status || "pending";
    if (previous === status) return;
    if (!transitions[previous] || !transitions[previous].includes(status)) throw new Error("এই অর্ডারের বর্তমান অবস্থা থেকে নির্বাচিত অবস্থা অনুমোদিত নয়।");
    const items = Array.isArray(order.items) ? order.items : [];
    const deduct = status === "confirmed" && order.stockDeducted !== true;
    const restore = status === "cancelled" && ["confirmed", "processing"].includes(previous) && order.stockDeducted === true;
    if (deduct || restore) {
      const refs = items.map(item => doc(db, "products", String(item.productId)));
      const snapshots = [];
      for (const ref of refs) snapshots.push(await transaction.get(ref));
      for (let i = 0; i < items.length; i++) {
        const snap = snapshots[i], item = items[i];
        if (!snap.exists()) throw new Error("একটি পণ্য পাওয়া যায়নি; স্টক আপডেট করা যায়নি।");
        const product = snap.data(), quantity = Number(item.quantity), stock = Number(product.stock);
        if (!Number.isSafeInteger(quantity) || quantity < 1 || !Number.isSafeInteger(stock) || stock < 0) throw new Error("পণ্যের স্টক তথ্য সঠিক নয়।");
        if (deduct && stock < quantity) throw new Error("পর্যাপ্ত স্টক নেই: " + String(product.name || item.name));
        transaction.update(refs[i], { stock: deduct ? stock - quantity : stock + quantity, updatedAt: serverTimestamp() });
      }
    }
    transaction.update(orderRef, { status, stockDeducted: deduct ? true : restore ? false : order.stockDeducted === true, updatedAt: serverTimestamp() });
  });
}
export async function getStoreSettings() {
  const snap = await getDoc(doc(db, "settings", "store"));
  return snap.exists() ? snap.data() : {};
}
export async function saveStoreSettings(settings) {
  requireAdmin();
  const allowed = ["name", "whatsapp", "phone", "email", "address"];
  const payload = {};
  for (const key of allowed) {
    const value = String(settings[key] || "").trim();
    if (value.length > (key === "address" ? 250 : 120)) throw new Error("দোকানের তথ্যের কোনো একটি ঘর অনেক বড়।");
    payload[key] = value;
  }
  await setDoc(doc(db, "settings", "store"), { ...payload, updatedAt: serverTimestamp() }, { merge: true });
}
