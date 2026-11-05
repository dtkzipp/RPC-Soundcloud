"use strict";

// Zen/Firefox normally exposes browser; some extension popup contexts expose
// only the Chrome-compatible callback API instead.
const extensionApi = globalThis.browser ?? globalThis.chrome;

function sendToBackground(message) {
  if (!extensionApi?.runtime?.sendMessage)
    return Promise.reject(new Error("API de l'extension indisponible"));
  if (globalThis.browser?.runtime?.sendMessage)
    return Promise.resolve(globalThis.browser.runtime.sendMessage(message));

  return new Promise((resolve, reject) => {
    try {
      extensionApi.runtime.sendMessage(message, response => {
        const error = extensionApi.runtime.lastError;
        if (error) reject(new Error(error.message));
        else resolve(response);
      });
    } catch (error) {
      reject(error);
    }
  });
}

const connection = document.getElementById("connection");
const dot = document.getElementById("dot");
const track = document.getElementById("track");
const events = document.getElementById("events");
const version = document.getElementById("version");
if (extensionApi?.runtime?.getManifest)
  version.textContent = extensionApi.runtime.getManifest().version;

async function refresh() {
  try {
    const state = await sendToBackground({ type: "get-status" });
    if (!state) throw new Error("Aucune reponse de l'extension");
    connection.textContent = state.connection === "connected" ? "Discord connecte"
      : state.connection === "error" ? "Connexion en erreur"
      : state.connection === "connecting" ? "Connexion en cours..."
      : "Discord non connecte";
    dot.className = "dot " + (state.connection === "connected" ? "ok" :
      state.connection === "error" ? "error" : "");
    track.textContent = state.track || "Aucun morceau detecte";
    events.replaceChildren();
    for (const entry of (state.events || []).slice(-8).reverse()) {
      const line = document.createElement("div");
      line.textContent = entry;
      events.appendChild(line);
    }
    if (!events.children.length) events.textContent = "Aucun evenement";
  } catch (error) {
    connection.textContent = "Statut indisponible";
    dot.className = "dot error";
    events.textContent = String(error);
  }
}
document.getElementById("refresh").addEventListener("click", async () => {
  try { await sendToBackground({ type: "force-sync" }); }
  catch (error) { events.textContent = String(error); }
  await refresh();
});
refresh();
setInterval(refresh, 3000);
