import { readFileSync } from "node:fs";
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
try {
  JSON.parse(readFileSync("firebase.json", "utf8"));
  console.log("PASS: firebase.json");
} catch (error) {
  console.error(`FAIL: firebase.json: ${error.message}`);
  failed = true;
}
for (const [file, required] of [
  ["firestore.rules", [
    "function isOwner()",
    "REPLACE_WITH_OWNER_AUTH_UID",
    "function validOrderItems(items)",
    "function orderTotalMatches(data)",
    'request.resource.data.status == "pending"',
    "allow read, write: if false"
  ]],
  ["storage.rules", [
    "REPLACE_WITH_OWNER_AUTH_UID",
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
  if (/allow\\s+(read|write|create|update|delete)\\s*:\\s*if\\s+true\\b/.test(source)) {
    console.error(`FAIL: ${file}: unconditional public allow rule detected`);
    failed = true;
    fileFailed = true;
  }
  if (!fileFailed) console.log(`PASS: ${file} security guardrails`);
}

if (failed) process.exit(1);
console.log("All static checks passed. Firebase Rules and live integration still need emulator/console testing.");
