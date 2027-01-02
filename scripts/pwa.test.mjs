import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync("sw.js", "utf8");
const manifest = JSON.parse(readFileSync("manifest.webmanifest", "utf8"));
const html = readFileSync("index.html", "utf8");

for (const [label, condition] of [
  ["service worker install handler", /addEventListener\(["']install["']/.test(worker)],
  ["service worker activation handler", /addEventListener\(["']activate["']/.test(worker)],
  ["service worker fetch handler", /addEventListener\(["']fetch["']/.test(worker)],
  ["offline navigation fallback", /caches\.match\(["']\/index\.html["']\)/.test(worker)],
  ["admin page bypass", /url\.pathname === ["']\/admin\.html["']/.test(worker)],
  ["Firebase client module bypass", /["']\/firebase-store\.js["']/.test(worker)],
  ["local Firebase config bypass", /["']\/firebase-config\.js["']/.test(worker)],
  ["cross-origin requests bypass", /url\.origin !== self\.location\.origin/.test(worker)],
  ["non-GET requests bypass", /request\.method !== ["']GET["']/.test(worker)],
  ["PWA manifest linked", /rel=["']manifest["']/.test(html)]
]) {
  assert.equal(condition, true, `Missing PWA safety feature: ${label}`);
  console.log(`PASS: ${label}`);
}

assert.equal(manifest.name, "MEHRAJ OFFICIAL", "Manifest app name must match the storefront");
assert.equal(manifest.start_url, "/", "Manifest start URL must remain the site root");
assert.equal(manifest.scope, "/", "Manifest scope must remain the site root");
assert.equal(manifest.display, "standalone", "Manifest must support installed-app display");
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0, "Manifest must declare an app icon");
console.log("PASS: PWA manifest metadata");
console.log("All PWA safety checks passed.");
