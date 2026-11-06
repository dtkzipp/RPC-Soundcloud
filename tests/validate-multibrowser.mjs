import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Script} from "node:vm";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const firefox = JSON.parse(read("extension-zen/manifest.json"));
const chromium = JSON.parse(read("extension-chromium/manifest.json"));
const bg = read("extension-zen/background.js");
const player = read("extension-zen/soundcloud.js");
const chromiumBuild = read("scripts/package-chromium.ps1");
const nativeInstaller = read("distribution/windows/install.ps1");
const site = read("site/index.html");

assert.equal(firefox.version, chromium.version);
assert.equal(firefox.manifest_version, 2);
assert.equal(chromium.manifest_version, 3);
assert.equal(chromium.background.service_worker, "background.js");
for (const path of Object.values(chromium.icons)) assert.match(path, /\.png$/);
assert.match(read("scripts/package-chromium.ps1"), /icon-\$size\.png/);
assert.deepEqual(chromium.permissions.includes("nativeMessaging"), true);
assert.ok(chromium.host_permissions.includes("https://soundcloud.com/*"));
assert.ok(chromium.content_scripts[0].matches.includes("https://soundcloud.com/*"));
assert.match(bg, /globalThis\.browser \|\| globalThis\.chrome/);
assert.match(player, /globalThis\.browser \|\| globalThis\.chrome/);
assert.doesNotMatch(bg, /new DOMParser/);
new Script(bg, {filename:"background.js"});
new Script(player, {filename:"soundcloud.js"});
assert.match(chromiumBuild, /extension-zen\\background\.js/);
assert.match(chromiumBuild, /extension-zen\\soundcloud\.js/);
assert.match(nativeInstaller, /allowed_origins/);
assert.match(nativeInstaller, /allowed_extensions/);
assert.match(nativeInstaller, /Google\\Chrome/);
assert.doesNotMatch(nativeInstaller, /Microsoft\\Edge|EdgeExtensionId/);
assert.match(nativeInstaller, /'\^\[a-p\]\{32\}\$'/);
assert.match(site, /id="installation"/);
assert.match(site, /id="navigateurs"/);
assert.match(site, /github\.com\/DtkZipp\/RPC-Soundcloud\/releases/);

console.log("PASS: multi-browser manifests, shared scripts, host registration, website.");
