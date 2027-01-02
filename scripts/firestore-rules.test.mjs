import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds
} from "@firebase/rules-unit-testing";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from "firebase/firestore";

const PROJECT_ID = "demo-mehraj-official";
const OWNER_UID = "2IPQ3nrCXwa8kso4lTmSK47pduK2";
const env = await initializeTestEnvironment({
  projectId: PROJECT_ID,
  firestore: { rules: readFileSync("firestore.rules", "utf8") }
});

const product = (overrides = {}) => ({
  name: "Test item",
  category: "Test",
  price: 10,
  stock: 8,
  image: "",
  emoji: "🛍️",
  description: "Rules test product",
  active: true,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...overrides
});

const branch = (overrides = {}) => ({
  name: "Test branch",
  address: "Test address",
  phone: "",
  whatsapp: "",
  hours: "09:00-18:00",
  active: true,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...overrides
});

try {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, "products", "active-product"), product());
    await setDoc(doc(db, "products", "inactive-product"), product({ active: false }));
    await setDoc(doc(db, "branches", "active-branch"), branch());
    await setDoc(doc(db, "branches", "inactive-branch"), branch({ active: false }));
  });

  const publicDb = env.unauthenticatedContext().firestore();
  const ownerDb = env.authenticatedContext(OWNER_UID).firestore();
  const otherUserDb = env.authenticatedContext("not-the-owner").firestore();

  await assertSucceeds(getDocs(query(collection(publicDb, "products"), where("active", "==", true))));
  await assertFails(getDoc(doc(publicDb, "products", "inactive-product")));
  await assertSucceeds(getDoc(doc(ownerDb, "products", "inactive-product")));
  await assertFails(setDoc(doc(otherUserDb, "products", "blocked-product"), product()));
  await assertSucceeds(setDoc(doc(ownerDb, "products", "owner-product"), product()));

  await assertSucceeds(getDocs(query(collection(publicDb, "branches"), where("active", "==", true))));
  await assertSucceeds(getDoc(doc(publicDb, "branches", "active-branch")));
  await assertFails(getDoc(doc(publicDb, "branches", "inactive-branch")));
  await assertSucceeds(getDoc(doc(ownerDb, "branches", "inactive-branch")));
  await assertFails(setDoc(doc(otherUserDb, "branches", "blocked-branch"), branch()));
  await assertSucceeds(setDoc(doc(ownerDb, "branches", "owner-branch"), branch()));
  await assertFails(setDoc(doc(ownerDb, "branches", "invalid-branch"), branch({ name: "" })));

  const validOrder = {
    customerName: "Test customer",
    customerPhone: "12345678",
    customerAddress: "Test address",
    items: [{ productId: "active-product", name: "Test item", price: 10, quantity: 2 }],
    total: 20,
    branchId: "online",
    status: "pending",
    createdAt: serverTimestamp()
  };
  await assertSucceeds(setDoc(doc(publicDb, "orders", "valid-public-order"), validOrder));
  await assertFails(getDoc(doc(publicDb, "orders", "valid-public-order")));
  await assertSucceeds(getDoc(doc(ownerDb, "orders", "valid-public-order")));
  await assertFails(setDoc(doc(publicDb, "orders", "inflated-total"), { ...validOrder, total: 1 }));
  await assertFails(setDoc(doc(publicDb, "orders", "inactive-product-order"), {
    ...validOrder,
    items: [{ productId: "inactive-product", name: "Test item", price: 10, quantity: 1 }],
    total: 10
  }));
  await assertFails(setDoc(doc(publicDb, "orders", "inactive-branch-order"), {
    ...validOrder,
    branchId: "inactive-branch"
  }));
  await assertSucceeds(setDoc(doc(publicDb, "orders", "active-branch-order"), {
    ...validOrder,
    branchId: "active-branch"
  }));
  await assertFails(setDoc(doc(publicDb, "orders", "forged-status"), { ...validOrder, status: "completed" }));
  await assertFails(getDocs(collection(otherUserDb, "orders")));

  // Owner-only order lifecycle: stock is deducted once on confirmation and
  // restored once when a confirmed/processing order is cancelled.
  await assertSucceeds(setDoc(doc(publicDb, "orders", "lifecycle-order"), validOrder));
  await assertFails(updateDoc(doc(publicDb, "orders", "lifecycle-order"), { status: "confirmed", stockDeducted: true, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(otherUserDb, "orders", "lifecycle-order"), { status: "confirmed", stockDeducted: true, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(ownerDb, "orders", "lifecycle-order"), { customerName: "Changed customer" }));
  await assertFails(updateDoc(doc(ownerDb, "orders", "lifecycle-order"), { status: "completed", updatedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(ownerDb, "orders", "lifecycle-order"), { status: "confirmed", stockDeducted: true, updatedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(ownerDb, "products", "active-product"), { stock: 6, updatedAt: serverTimestamp() }));
  const afterConfirm = await getDoc(doc(ownerDb, "products", "active-product"));
  assert.equal(afterConfirm.data().stock, 6, "owner stock update should persist after confirmation");
  await assertSucceeds(updateDoc(doc(ownerDb, "orders", "lifecycle-order"), { status: "processing", stockDeducted: true, updatedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(ownerDb, "orders", "lifecycle-order"), { status: "cancelled", stockDeducted: false, updatedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(ownerDb, "products", "active-product"), { stock: 8, updatedAt: serverTimestamp() }));
  const afterCancel = await getDoc(doc(ownerDb, "products", "active-product"));
  assert.equal(afterCancel.data().stock, 8, "owner stock restoration should persist after cancellation");

  await assertSucceeds(setDoc(doc(publicDb, "orders", "pending-cancel-order"), validOrder));
  await assertSucceeds(updateDoc(doc(ownerDb, "orders", "pending-cancel-order"), { status: "cancelled", stockDeducted: false, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(ownerDb, "orders", "pending-cancel-order"), { status: "confirmed", stockDeducted: false, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(ownerDb, "orders", "lifecycle-order"), { status: "shipped", stockDeducted: false, updatedAt: serverTimestamp() }));

  console.log("PASS: public users can read active products only");
  console.log("PASS: owner-only product access is enforced");
  console.log("PASS: public users can read active branches only");
  console.log("PASS: branch writes and invalid branch data are owner-protected");
  console.log("PASS: orders accept active branches and reject inactive branches");
  console.log("PASS: customers can create valid pending orders without reading orders");
  console.log("PASS: forged totals, inactive products, and forged order status are rejected");
  console.log("PASS: order records are readable by the owner only");
  console.log("PASS: order lifecycle rejects customer edits and invalid status jumps");
  console.log("PASS: order stock flags cannot be forged by clients");
  console.log("PASS: pending cancellation is allowed without stock deduction");
} finally {
  await env.cleanup();
}
