"use strict";
const connection = document.getElementById("connection");
const dot = document.getElementById("dot");
const track = document.getElementById("track");
const events = document.getElementById("events");
async function refresh() {
  try {
    const state = await browser.runtime.sendMessage({ type: "get-status" });
    if (!state) throw new Error("Aucune réponse de l'extension");
    connection.textContent = state.connection === "connected" ? "Discord connecté"
      : state.connection === "error" ? "Connexion en erreur"
      : state.connection === "connecting" ? "Connexion en cours..."
      : "Discord non connecté";
    dot.className = "dot " + (state.connection === "connected" ? "ok" :
      state.connection === "error" ? "error" : "");
    track.textContent = state.track || "Aucun morceau détecté";
    events.replaceChildren();
    for (const entry of (state.events || []).slice(-8).reverse()) {
      const line = document.createElement("div");
      line.textContent = entry;
      events.appendChild(line);
    }
    if (!events.children.length) events.textContent = "Aucun événement";
  } catch (error) {
    connection.textContent = "Statut indisponible";
    dot.className = "dot error";
    events.textContent = String(error);
  }
}
document.getElementById("refresh").addEventListener("click", async () => {
  await browser.runtime.sendMessage({ type: "force-sync" }).catch(() => {});
  await refresh();
});
refresh();
setInterval(refresh, 3000);
