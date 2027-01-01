import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const files = ["index.html", "admin.html"];
let failed = false;

for (const file of files) {
  const html = readFileSync(file, "utf8");
  const scripts = [...html.matchAll(/<script(?:\\s+type=["']module["'])?[^>]*>([\\s\\S]*?)<\\/script>/gi)];
  if (!scripts.length) {
    console.error(`FAIL: ${file} has no inline scripts`);
    failed = true;
    continue;
  }
  for (let i = 0; i < scripts.length; i++) {
    const result = spawnSync(process.execPath, ["--check", "--input-type=module"], {
      input: scripts[i][1],
      encoding: "utf8"
    });
    if (result.status !== 0) {
      console.error(`FAIL: ${file} inline script ${i + 1}\\n${result.stderr}`);
      failed = true;
    } else {
      console.log(`PASS: ${file} inline script ${i + 1}`);
    }
  }
}

const moduleFiles = ["firebase-store.js"];
for (const file of moduleFiles) {
  const result = spawnSync(process.execPath, ["--check", "--input-type=module"], {
    input: readFileSync(file, "utf8"),
    encoding: "utf8"
  });
  if (result.status !== 0) {
    console.error(`FAIL: ${file}\\n${result.stderr}`);
    failed = true;
  } else {
    console.log(`PASS: ${file}`);
  }
}

for (const file of ["firebase.json", "firebase-config.example.js"]) {
  if (file.endsWith(".json")) {
    try {
      JSON.parse(readFileSync(file, "utf8"));
      console.log(`PASS: ${file} JSON parse`);
    } catch (error) {
      console.error(`FAIL: ${file}: ${error.message}`);
      failed = true;
    }
  }
}

if (failed) process.exit(1);
console.log("Static validation completed. Firebase rules and live services still require Firebase Emulator/Console testing.");
