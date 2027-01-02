import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds
} from "@firebase/rules-unit-testing";
import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc
} from "firebase/firestore";
import { ref, uploadBytes } from "firebase/storage";

const ownerUid = "2IPQ3nrCXwa8kso4lTmSK47pduK2";
const projectId = "demo-mehraj-official";
const testEnv = await initializeTestEnvironment({
  projectId,
  firestore: { rules: readFileSync("firestore.rules", "utf8") },
  storage: { rules: readFileSync("storage.rules", "utf8") }
});

const activeProduct = {
  name: "Test item",
  category: "Test",
  price: 100,
  stock: 8,
  image: "",
  emoji: "📦",
  description: "Rules test item",
  active: true,
  createdAt: new Date(),
  updatedAt: new Date()
};

try {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "products", "active-item"), activeProduct);
    await setDoc(doc(db, "products", "inactive-item"), { ...activeProduct, active: false });
  });

  const guestDb = testEnv.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(guestDb, "products", "active-item")));
  await assertFails(getDoc(doc(guestDb, "products", "inactive-item")));
  await assertFails(setDoc(doc(guestDb, "products", "guest-write"), activeProduct));
  console.log("PASS: public can read active products only; guest writes are denied");

  const ownerDb = testEnv.authenticatedContext(ownerUid).firestore();
  await assertSucceeds(setDoc(doc(ownerDb, "products", "owner-item"), {
    ...activeProduct,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(ownerDb, "products", "invalid-item"), {
    ...activeProduct,
    price: -1,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  }));
  console.log("PASS: owner product writes are validated");

  const validOrder = {
    customerName: "Rules Test",
    customerPhone: "12345678",
    customerAddress: "Test address",
    items: [{ productId: "active-item", name: "Test item", price: 100, quantity: 2 }],
    total: 200,
    fulfillmentMode: "delivery",
    status: "pending",
    createdAt: serverTimestamp()
  };
  await assertSucceeds(setDoc(doc(guestDb, "orders", "valid-order"), validOrder));
  await assertFails(setDoc(doc(guestDb, "orders", "forged-price"), {
    ...validOrder,
    items: [{ ...validOrder.items[0], price: 1 }],
    total: 2
  }));
  await assertFails(setDoc(doc(guestDb, "orders", "forged-total"), {
    ...validOrder,
    total: 199
  }));
  console.log("PASS: valid pending orders succeed; forged prices and totals are denied");

  const ownerStorage = testEnv.authenticatedContext(ownerUid).storage();
  const guestStorage = testEnv.unauthenticatedContext().storage();
  const smallImage = new Uint8Array([1, 2, 3, 4]);
  await assertSucceeds(uploadBytes(ref(ownerStorage, `product-images/${ownerUid}/valid.webp`), smallImage, {
    contentType: "image/webp"
  }));
  await assertFails(uploadBytes(ref(guestStorage, `product-images/${ownerUid}/guest.webp`), smallImage, {
    contentType: "image/webp"
  }));
  await assertFails(uploadBytes(ref(ownerStorage, `product-images/${ownerUid}/bad.txt`), smallImage, {
    contentType: "text/plain"
  }));
  await assertFails(uploadBytes(ref(ownerStorage, `product-images/${ownerUid}/large.webp`), new Uint8Array(5 * 1024 * 1024), {
    contentType: "image/webp"
  }));
  console.log("PASS: Storage restricts uploads to owner, allowed image types, and files under 5 MB");
} finally {
  await testEnv.cleanup();
}
