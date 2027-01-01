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
if (failed) process.exit(1);
console.log("Static checks passed. Firebase Rules and live integration still need emulator/console testing.");
