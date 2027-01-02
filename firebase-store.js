// MEHRAJ OFFICIAL — Firebase client data layer
// Requires firebase-config.js (copy from firebase-config.example.js).
// Never add a service-account key or admin credential to this browser app.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, setPersistence, browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  getFirestore, collection, doc, getDocs, getDoc, setDoc, addDoc,
  updateDoc, deleteDoc, query, orderBy, where, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Keep admin identity in Firebase Authentication; never trust a client-side password.
export function watchAuth(callback) {
  return onAuthStateChanged(auth, callback);
}
export async function adminLogin(email, password) {
  await setPersistence(auth, browserSessionPersistence);
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}
export async function adminLogout() {
  await signOut(auth);
}
function requireAdmin() {
  const user = auth.currentUser;
  if (!user) throw new Error("প্রথমে Admin হিসেবে লগইন করুন।");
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

// Admin: authenticated owner can see all products, including inactive ones.
export async function listProducts() {
  requireAdmin();
  const snap = await getDocs(query(collection(db, "products"), orderBy("createdAt", "desc")));
  return snap.docs.map(item => ({ id: item.id, ...item.data() }));
}
export async function saveProduct(product) {
  requireAdmin();
  const { id, ...data } = product;
  const payload = { ...data, updatedAt: serverTimestamp() };
  if (id) {
    await updateDoc(doc(db, "products", String(id)), payload);
    return id;
  }
  const ref = await addDoc(collection(db, "products"), {
    ...payload, createdAt: serverTimestamp()
  });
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
  const ref = await addDoc(collection(db, "orders"), {
    customerName, customerPhone, customerAddress, items, total,
    status: "pending", createdAt: serverTimestamp()
  });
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
  await updateDoc(doc(db, "orders", String(id)), {
    status, updatedAt: serverTimestamp()
  });
}
export async function getStoreSettings() {
  const snap = await getDoc(doc(db, "settings", "store"));
  return snap.exists() ? snap.data() : {};
}
export async function saveStoreSettings(settings) {
  requireAdmin();
  await setDoc(doc(db, "settings", "store"), {
    ...settings, updatedAt: serverTimestamp()
  }, { merge: true });
}
