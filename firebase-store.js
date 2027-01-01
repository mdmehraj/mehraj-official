// MEHRAJ OFFICIAL — Firebase client data layer
// Requires firebase-config.js (copy from firebase-config.example.js).
// Never add a service-account key or admin credential to this browser app.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  getFirestore, collection, doc, getDocs, getDoc, setDoc, addDoc,
  updateDoc, deleteDoc, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Keep admin identity in Firebase Authentication; never trust a client-side password.
export function watchAuth(callback) {
  return onAuthStateChanged(auth, callback);
}
export async function adminLogin(email, password) {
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

// Products are public-readable only after matching Firestore rules are deployed.
export async function listProducts() {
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
export async function removeProduct(id) {
  requireAdmin();
  await deleteDoc(doc(db, "products", String(id)));
}

// Customer order creation can be enabled only after rules validate the allowed fields.
export async function createOrder(order) {
  const ref = await addDoc(collection(db, "orders"), {
    ...order, status: "pending", createdAt: serverTimestamp()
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
