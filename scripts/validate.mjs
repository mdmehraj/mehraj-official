import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

let failed = false;
for (const file of ["index.html", "admin.html"]) {
  const html = readFileSync(file, "utf8");
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)];
  if (!scripts.length) {
    console.error(`FAIL: ${file}: no script tags found`);
    failed = true;
    continue;
  }
  for (let i = 0; i < scripts.length; i++) {
    const result = spawnSync(process.execPath, ["--check", "--input-type=module"], {
      input: scripts[i][1],
      encoding: "utf8"
    });
    if (result.status !== 0) {
      console.error(`FAIL: ${file} script ${i + 1}\n${result.stderr}`);
      failed = true;
    } else {
      console.log(`PASS: ${file} script ${i + 1}`);
    }
  }
}
for (const file of ["firebase-store.js"]) {
  const result = spawnSync(process.execPath, ["--check", "--input-type=module"], {
    input: readFileSync(file, "utf8"),
    encoding: "utf8"
  });
  if (result.status !== 0) {
    console.error(`FAIL: ${file}\n${result.stderr}`);
    failed = true;
  } else {
    console.log(`PASS: ${file}`);
  }
}
let firebaseConfig;
try {
  firebaseConfig = JSON.parse(readFileSync("firebase.json", "utf8"));
  console.log("PASS: firebase.json");
} catch (error) {
  console.error(`FAIL: firebase.json: ${error.message}`);
  failed = true;
}
if (firebaseConfig) {
  for (const [key, expected] of [["firestore", "firestore.rules"], ["storage", "storage.rules"]]) {
    if (firebaseConfig[key]?.rules !== expected) {
      console.error(`FAIL: firebase.json: ${key}.rules must point to ${expected}`);
      failed = true;
    } else {
      console.log(`PASS: firebase.json ${key} rules path`);
    }
  }
}
const ignore = readFileSync(".gitignore", "utf8").split(/\r?\n/).map(line => line.trim());
if (!ignore.includes("firebase-config.js")) {
  console.error("FAIL: .gitignore must exclude the local firebase-config.js file");
  failed = true;
} else {
  console.log("PASS: local Firebase config is gitignored");
}
if (existsSync("firebase-config.js")) {
  console.error("FAIL: firebase-config.js must not be present in the repository checkout");
  failed = true;
} else {
  console.log("PASS: no local firebase-config.js is tracked in the checkout");
}
const configTemplate = readFileSync("firebase-config.example.js", "utf8");
for (const placeholder of ["YOUR_FIREBASE_WEB_API_KEY", "YOUR_PROJECT_ID", "YOUR_MESSAGING_SENDER_ID", "YOUR_FIREBASE_APP_ID"]) {
  if (!configTemplate.includes(placeholder)) {
    console.error(`FAIL: firebase-config.example.js is missing expected placeholder: ${placeholder}`);
    failed = true;
  }
}
if (!configTemplate.includes('storageBucket: "YOUR_PROJECT_ID.firebasestorage.app"')) {
  console.error("FAIL: firebase-config.example.js storageBucket must use the Firebase Storage bucket placeholder");
  failed = true;
} else {
  console.log("PASS: Firebase Storage bucket placeholder");
}
if (/AIza[0-9A-Za-z_-]{30,}/.test(configTemplate)) {
  console.error("FAIL: firebase-config.example.js appears to contain a real Firebase API key instead of a placeholder");
  failed = true;
}
if (!failed) console.log("PASS: Firebase config template contains placeholders only");
for (const [file, required] of [
  ["firestore.rules", [
    "function isOwner()",
    'request.auth.uid == "2IPQ3nrCXwa8kso4lTmSK47pduK2"',
    "function validOrderItems(items)",
    "product.data.name == name",
    "function orderTotalMatches(data)",
    'request.resource.data.status == "pending"',
    "request.resource.data.createdAt == request.time",
    "allow read, write: if false"
  ]],
  ["storage.rules", [
    'request.auth.uid == "2IPQ3nrCXwa8kso4lTmSK47pduK2"',
    "request.resource.size < 5 * 1024 * 1024",
    "image/(jpeg|png|webp)",
    "allow read, write: if false"
  ]]
]) {
  const source = readFileSync(file, "utf8");
  let fileFailed = false;
  for (const fragment of required) {
    if (!source.includes(fragment)) {
      console.error(`FAIL: ${file}: expected security guardrail missing: ${fragment}`);
      failed = true;
      fileFailed = true;
    }
  }
  if (/allow\s+(write|create|update|delete)\s*:\s*if\s+true\b/.test(source)) {
    console.error(`FAIL: ${file}: unconditional public allow rule detected`);
    failed = true;
    fileFailed = true;
  }
  if (!fileFailed) console.log(`PASS: ${file} security guardrails`);
}


const branchRules = readFileSync("firestore.rules", "utf8");
for (const fragment of ["function validBranch(data)", "match /branches/{branchId}", "allow read: if resource.data.active == true || isOwner()", '"items", "total", "branchId", "status", "createdAt', "get(/databases/$(database)/documents/branches/$(request.resource.data.branchId)).data.active == true", "allow delete: if isOwner()"]) {
  if (!branchRules.includes(fragment)) {
    console.error("FAIL: branch security rule missing: " + fragment);
    failed = true;
  }
}
const branchStore = readFileSync("firebase-store.js", "utf8");
for (const fragment of ["export async function listBranches()", "export async function listAdminBranches()", "export async function saveBranch(branch)", "export async function removeBranch(id)", 'branchId: String(order.branchId || "online")']) {
  if (!branchStore.includes(fragment)) {
    console.error("FAIL: branch data layer missing: " + fragment);
    failed = true;
  }
}
const adminHtml = readFileSync("admin.html", "utf8");
for (const fragment of ['data-tab="branches"', 'id="branchForm"', 'id="branchRows"', "listAdminBranches", "saveBranch"]) {
  if (!adminHtml.includes(fragment)) {
    console.error("FAIL: admin branch management missing: " + fragment);
    failed = true;
  }
}
const storefrontHtml = readFileSync("index.html", "utf8");
for (const fragment of ['id="branches"', 'id="branchCards"', 'id="orderBranch"', "store.listBranches()", "createOrder({customerName:n,customerPhone:ph,customerAddress:ad,items,total:sum,branchId})"]) {
  if (!storefrontHtml.includes(fragment)) {
    console.error("FAIL: public branch directory missing: " + fragment);
    failed = true;
  }
}
if (!failed) console.log("PASS: branch directory, admin management, and owner-only rules");
const firestoreSource = readFileSync("firestore.rules", "utf8");
if (/match \/users\/\{userId\}/.test(firestoreSource)) {
  console.error("FAIL: firestore.rules: unused /users access must remain denied until a profile schema is defined");
  failed = true;
} else console.log("PASS: unused user profile collection remains denied");
const storeSource = readFileSync("firebase-store.js", "utf8");
if (!storeSource.includes("browserSessionPersistence") || !storeSource.includes("setPersistence(auth, browserSessionPersistence)")) {
  console.error("FAIL: Admin authentication must use browser session persistence");
  failed = true;
} else console.log("PASS: Admin session persistence");


const configSource = readFileSync("firebase-config.example.js", "utf8");
if (!configSource.includes("YOUR_RECAPTCHA_V3_SITE_KEY")) {
  console.error("FAIL: Firebase config template must document the optional App Check site key");
  failed = true;
} else console.log("PASS: optional App Check config placeholder");
const productRuleSource = readFileSync("firestore.rules", "utf8");
for (const fragment of ["function validProduct(data)", "data.price is int", "data.stock is int", "data.active is bool"]) {
  if (!productRuleSource.includes(fragment)) {
    console.error("FAIL: Firestore product validation missing: " + fragment);
    failed = true;
  }
}
if (!failed) console.log("PASS: Firestore product field validation");
const appSource = readFileSync("firebase-store.js", "utf8");
for (const fragment of ["user.uid !== OWNER_UID", "runTransaction(db", "order.stockDeducted !== true", "order.stockDeducted === true", "parsed.protocol !== \"https:\""]) {
  if (!appSource.includes(fragment)) {
    console.error("FAIL: application security guard missing: " + fragment);
    failed = true;
  }
}
if (!failed) console.log("PASS: owner guard, transactional stock, and HTTPS image URL checks");

const exportSource = readFileSync("admin.html", "utf8");
for (const fragment of [
  "function csvCell(value)",
  'trimStart()[0]',
  'link.download="mehraj-official-orders-"',
  'link.download="mehraj-official-inventory-"',
  'const csv="\\uFEFF"',
  '.join("\\r\\n")'
]) {
  if (!exportSource.includes(fragment)) {
    console.error("FAIL: Admin CSV export safety/format check missing: " + fragment);
    failed = true;
  }
}
if (!failed) console.log("PASS: CSV exports include UTF-8 BOM, CRLF rows, and formula-injection protection");

if (failed) process.exit(1);
console.log("All static checks passed. Firebase Rules and live integration still need emulator/console testing.");
