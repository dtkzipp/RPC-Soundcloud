"use strict";

const DOWNLOAD_URL =
  "https://pub-ebdc514ce16c4787b05ea0c4b2f1c58c.r2.dev/RPC-SoundCloud-Setup.exe";

const hostStatus = document.getElementById("host-status");
const discordStatus = document.getElementById("discord-status");
const trackTitle = document.getElementById("track-title");
const message = document.getElementById("message");
const download = document.getElementById("download");
const refresh = document.getElementById("refresh");

download.href = DOWNLOAD_URL;

function setStatus(element, label, state) {
  element.textContent = label;
  element.dataset.state = state;
}

async function updateStatus() {
  try {
    const status = await browser.runtime.sendMessage({
      type: "get-status",
    });

    trackTitle.textContent = status.track || "No active track";

    const installed = status.host === "available";
    const missing = status.host === "unavailable";

    setStatus(
      hostStatus,
      installed ? "Installed" : missing ? "Unavailable" : "Checking",
      installed ? "success" : missing ? "error" : "pending",
    );

    const connected = status.connection === "connected";

    setStatus(
      discordStatus,
      connected ? "Connected" : "Waiting",
      connected ? "success" : "pending",
    );

    download.hidden = !missing;

    if (connected && installed) {
      message.textContent = "Your SoundCloud activity is connected to Discord.";
    } else if (missing) {
      message.textContent =
        "Install or repair the Windows companion, then refresh your connection.";
    } else if (installed) {
      message.textContent =
        "Open Discord Desktop and play a track on SoundCloud.";
    } else {
      message.textContent = "Checking the Windows companion...";
    }
  } catch {
    message.textContent = "Unable to retrieve the connection status.";
  }
}

refresh.addEventListener("click", async () => {
  refresh.disabled = true;

  try {
    await browser.runtime.sendMessage({
      type: "force-sync",
    });

    await updateStatus();
  } catch {
    message.textContent = "Unable to refresh the connection.";
  } finally {
    refresh.disabled = false;
  }
});

updateStatus();
setInterval(updateStatus, 1500);
