// Run with: node tests/validate-extension.mjs
// No dependencies, no network and no Discord account required.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script, runInNewContext } from "node:vm";

const read = (path) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8");
const manifest = JSON.parse(read("browser-extension/manifest.json"));
const player = read("browser-extension/soundcloud.js");
const background = read("browser-extension/background.js");
const model = read("src/RpcSoundcloud.Host/SongSnapshot.cs");
const discord = read("src/RpcSoundcloud.Host/DiscordIpc.cs");
const program = read("src/RpcSoundcloud.Host/Program.cs");
const installer = read("scripts/install.ps1");
const setup = read("src/RpcSoundcloud.Setup/MainWindow.xaml.cs");
const setupHtml = read("browser-extension/setup.html");
const setupJs = read("browser-extension/setup.js");

new Script(player, { filename: "soundcloud.js" });
new Script(background, { filename: "background.js" });
new Script(setupJs, { filename: "setup.js" });
assert.equal(manifest.manifest_version, 2);
assert.equal(
  manifest.browser_specific_settings.gecko.id,
  "rpc-soundcloud@dtkzipp.local",
);
assert.match(installer, /rpc-soundcloud@dtkzipp\.local/);
assert.match(background, /com\.dtkzipp\.rpc_soundcloud/);
assert.match(installer, /com\.dtkzipp\.rpc_soundcloud/);
assert.match(player, /duration:\s*times\.duration/);
assert.match(background, /duration:\s*song\.duration/);
assert.match(model, /JsonPropertyName\("duration"\)/);
assert.match(discord, /end = start \+ duration/);
assert.match(program, /var seeked/);
assert.match(player, /request-snapshot/);
assert.match(background, /setInterval\(\s*\(\)\s*=>/);
assert.match(discord, /small_image/);
assert.match(discord, /Écouter sur SoundCloud/);

function extractFunction(name) {
  const match = player.match(
    new RegExp("function " + name + "\\([^]*?^}", "m"),
  );
  assert.ok(match, "Missing function " + name);
  return match[0];
}
const timeFunctions = ["parseClock", "timeFrom", "playbackTimes"]
  .map(extractFunction)
  .join("\n");
const nodes = new Map([
  [
    ".playbackTimeline__timePassed span[aria-hidden=true]",
    {
      getAttribute: () => null,
      textContent: "1:36",
    },
  ],
  [
    ".playbackTimeline__duration span[aria-hidden=true]",
    {
      getAttribute: () => null,
      textContent: "4:03",
    },
  ],
]);
const context = {
  document: { querySelector: (selector) => nodes.get(selector) || null },
};
runInNewContext(timeFunctions, context);
assert.equal(runInNewContext('parseClock("3:21")', context), 201);
assert.equal(runInNewContext('parseClock("1:01:02")', context), 3662);
assert.equal(runInNewContext('parseClock("invalid")', context), null);
const times = runInNewContext("playbackTimes()", context);
assert.equal(times.elapsed, 96);
assert.equal(times.duration, 243);
// RPC SoundCloud 0.7.1

assert.equal(manifest.version, "0.7.1");
assert.equal(manifest.name, "RPC SoundCloud");

assert.ok(manifest.permissions.includes("nativeMessaging"));
assert.ok(manifest.permissions.includes("alarms"));

assert.equal(manifest.browser_action.default_popup, "setup.html");

assert.ok(setup.includes(manifest.browser_specific_settings.gecko.id));

assert.ok(setup.includes("com.dtkzipp.rpc_soundcloud"));

assert.match(background, /hostState/);
assert.match(background, /get-status/);
assert.match(background, /force-sync/);
assert.match(background, /runtime\.onInstalled/);

assert.match(setupHtml, /id="host-status"/);
assert.match(setupHtml, /id="discord-status"/);
assert.match(setupHtml, /id="download"/);
assert.match(setupHtml, /id="refresh"/);

assert.match(setupJs, /get-status/);
assert.match(setupJs, /force-sync/);
assert.match(setupJs, /RPC-SoundCloud-Setup\.exe/);

console.log("PASS: RPC SoundCloud 0.7.1 setup validation.");
console.log(
  "PASS: manifest/native host ids, JavaScript syntax, duration parsing, Discord fields, reconnect/seek support.",
);
