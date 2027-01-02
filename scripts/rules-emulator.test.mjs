import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds
} from "@firebase/rules-unit-testing";
import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, serverTimestamp
} from "firebase/firestore";

const projectId = "demo-mehraj-official";
const ownerUid = "2IPQ3nrCXwa8kso4lTmSK47pduK2";
const otherUid = "not-the-owner";
let env;
let ownerDb;
let otherDb;
let publicDb;

before(async () => {
  env = await initializeTestEnvironment({
    projectId,
    firestore: { rules: await readFile("firestore.rules", "utf8") },
    storage: { rules: await readFile("storage.rules", "utf8") }
  });
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.clearStorage();
  ownerDb = env.authenticatedContext(ownerUid).firestore();
  otherDb = env.authenticatedContext(otherUid).firestore();
  publicDb = env.unauthenticatedContext().firestore();

  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, "products", "active-1"), {
      name: "Test item", category: "Test", price: 100, stock: 8,
      image: "", emoji: "x", description: "", active: true,
      createdAt: new Date(), updatedAt: new Date()
    });
    await setDoc(doc(db, "products", "inactive-1"), {
      name: "Hidden item", category: "Test", price: 50, stock: 4,
      image: "", emoji: "x", description: "", active: false,
      createdAt: new Date(), updatedAt: new Date()
    });
    await setDoc(doc(db, "locations", "pickup-1"), {
      name: "Test pickup", address: "Doha", phone: "", hours: "",
      description: "", active: true, createdAt: new Date(), updatedAt: new Date()
    });
    await setDoc(doc(db, "locations", "pickup-disabled"), {
      name: "Closed pickup", address: "Doha", phone: "", hours: "",
      description: "", active: false, createdAt: new Date(), updatedAt: new Date()
    });
  });
});

after(async () => {
  await env?.cleanup();
});

function order(overrides = {}) {
  return {
    customerName: "Test Customer",
    customerPhone: "55500000",
    customerAddress: "Doha",
    items: [{ productId: "active-1", name: "Test item", price: 100, quantity: 2 }],
    total: 200,
    fulfillmentMode: "delivery",
    status: "pending",
    createdAt: serverTimestamp(),
    ...overrides
  };
}

test("public users can read active products but not inactive products", async () => {
  await assertSucceeds(getDoc(doc(publicDb, "products", "active-1")));
  await assertFails(getDoc(doc(publicDb, "products", "inactive-1")));
});

test("only owner can read inactive products and write product records", async () => {
  await assertSucceeds(getDoc(doc(ownerDb, "products", "inactive-1")));
  const payload = {
    name: "Owner item", category: "Test", price: 10, stock: 2,
    image: "", emoji: "x", description: "", active: true,
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  };
  await assertSucceeds(setDoc(doc(ownerDb, "products", "owner-created"), payload));
  await assertFails(setDoc(doc(otherDb, "products", "other-created"), payload));
  await assertFails(setDoc(doc(publicDb, "products", "public-created"), payload));
});

test("public users can create a valid pending delivery order", async () => {
  await assertSucceeds(addDoc(collection(publicDb, "orders"), order()));
});

test("invalid totals, excessive stock, and inactive products are rejected", async () => {
  await assertFails(addDoc(collection(publicDb, "orders"), order({ total: 199 })));
  await assertFails(addDoc(collection(publicDb, "orders"), order({
    items: [{ productId: "active-1", name: "Test item", price: 100, quantity: 9 }],
    total: 900
  })));
  await assertFails(addDoc(collection(publicDb, "orders"), order({
    items: [{ productId: "inactive-1", name: "Hidden item", price: 50, quantity: 1 }],
    total: 50
  })));
});

test("pickup orders require an active matching location", async () => {
  await assertSucceeds(addDoc(collection(publicDb, "orders"), order({
    fulfillmentMode: "pickup", locationId: "pickup-1", locationName: "Test pickup"
  })));
  await assertFails(addDoc(collection(publicDb, "orders"), order({
    fulfillmentMode: "pickup", locationId: "pickup-disabled", locationName: "Closed pickup"
  })));
  await assertFails(addDoc(collection(publicDb, "orders"), order({
    fulfillmentMode: "pickup", locationId: "pickup-1", locationName: "Forged name"
  })));
});

test("only owner can read or change orders", async () => {
  const created = await addDoc(collection(publicDb, "orders"), order());
  await assertSucceeds(getDoc(doc(ownerDb, "orders", created.id)));
  await assertFails(getDoc(doc(otherDb, "orders", created.id)));
  await assertFails(getDoc(doc(publicDb, "orders", created.id)));
  await assertFails(setDoc(doc(otherDb, "orders", created.id), { status: "confirmed" }, { merge: true }));
});

test("catch-all collections remain denied", async () => {
  await assertFails(getDoc(doc(publicDb, "private-data", "secret")));
  await assertFails(setDoc(doc(ownerDb, "users", ownerUid), { name: "not enabled" }));
});

test("product images are public-read and owner-only upload/delete", async () => {
  const ownerStorage = env.authenticatedContext(ownerUid).storage();
  const otherStorage = env.authenticatedContext(otherUid).storage();
  const anonymousStorage = env.unauthenticatedContext().storage();
  const bytes = new Uint8Array([1, 2, 3, 4]);
  const ownerRef = ownerStorage.ref(`product-images/${ownerUid}/valid.png`);
  await assertSucceeds(ownerRef.put(bytes, { contentType: "image/png" }));
  await assertSucceeds(anonymousStorage.ref(`product-images/${ownerUid}/valid.png`).getDownloadURL());
  await assertFails(otherStorage.ref(`product-images/${otherUid}/blocked.png`).put(bytes, { contentType: "image/png" }));
  await assertFails(ownerStorage.ref(`product-images/${otherUid}/wrong-owner.png`).put(bytes, { contentType: "image/png" }));
  await assertFails(ownerStorage.ref(`product-images/${ownerUid}/bad.svg`).put(bytes, { contentType: "image/svg+xml" }));
  await assertSucceeds(ownerRef.delete());
});
