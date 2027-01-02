import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds
} from "@firebase/rules-unit-testing";
import {
  ref,
  uploadBytes,
  getBytes,
  deleteObject
} from "firebase/storage";

const PROJECT_ID = "demo-mehraj-official";
const OWNER_UID = "2IPQ3nrCXwa8kso4lTmSK47pduK2";
const env = await initializeTestEnvironment({
  projectId: PROJECT_ID,
  storage: { rules: readFileSync("storage.rules", "utf8") }
});

try {
  const ownerStorage = env.authenticatedContext(OWNER_UID).storage();
  const otherStorage = env.authenticatedContext("not-the-owner").storage();
  const publicStorage = env.unauthenticatedContext().storage();
  const imageBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

  const ownerImage = ref(ownerStorage, `product-images/${OWNER_UID}/owner-test.png`);
  await assertSucceeds(uploadBytes(ownerImage, imageBytes, { contentType: "image/png" }));
  await assertSucceeds(getBytes(ref(publicStorage, `product-images/${OWNER_UID}/owner-test.png`)));
  await assertFails(uploadBytes(
    ref(otherStorage, "product-images/not-the-owner/blocked.png"),
    imageBytes,
    { contentType: "image/png" }
  ));
  await assertFails(uploadBytes(
    ref(ownerStorage, "product-images/not-the-owner/wrong-folder.png"),
    imageBytes,
    { contentType: "image/png" }
  ));
  await assertFails(uploadBytes(
    ref(ownerStorage, `product-images/${OWNER_UID}/blocked.svg`),
    imageBytes,
    { contentType: "image/svg+xml" }
  ));
  await assertFails(uploadBytes(
    ref(publicStorage, "product-images/anonymous/blocked.png"),
    imageBytes,
    { contentType: "image/png" }
  ));
  await assertFails(deleteObject(ref(otherStorage, `product-images/${OWNER_UID}/owner-test.png`)));
  await assertSucceeds(deleteObject(ownerImage));

  console.log("PASS: owner can upload supported product images");
  console.log("PASS: product images are publicly readable");
  console.log("PASS: non-owner and anonymous uploads are rejected");
  console.log("PASS: uploads to another user's folder are rejected");
  console.log("PASS: unsupported image MIME types are rejected");
  console.log("PASS: owner can delete their product images");
} finally {
  await env.cleanup();
}
