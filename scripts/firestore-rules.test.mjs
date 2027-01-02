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

try {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, "products", "active-product"), product());
    await setDoc(doc(db, "products", "inactive-product"), product({ active: false }));
  });

  const publicDb = env.unauthenticatedContext().firestore();
  const ownerDb = env.authenticatedContext(OWNER_UID).firestore();
  const otherUserDb = env.authenticatedContext("not-the-owner").firestore();

  await assertSucceeds(getDocs(query(collection(publicDb, "products"), where("active", "==", true))));
  await assertFails(getDoc(doc(publicDb, "products", "inactive-product")));
  await assertSucceeds(getDoc(doc(ownerDb, "products", "inactive-product")));
  await assertFails(setDoc(doc(otherUserDb, "products", "blocked-product"), product()));
  await assertSucceeds(setDoc(doc(ownerDb, "products", "owner-product"), product()));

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
  await assertFails(setDoc(doc(publicDb, "orders", "forged-status"), { ...validOrder, status: "completed" }));
  await assertFails(setDoc(doc(otherUserDb, "orders", "other-user-read-attempt"), { ...validOrder, total: 20 }));

  console.log("PASS: public users can read active products only");
  console.log("PASS: owner-only product access is enforced");
  console.log("PASS: customers can create valid pending orders without reading orders");
  console.log("PASS: forged totals, inactive products, and forged order status are rejected");
  console.log("PASS: order records are readable by the owner only");
} finally {
  await env.cleanup();
}
