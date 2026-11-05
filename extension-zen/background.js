"use strict";
const HOST = "com.dtkzipp.rpc_soundcloud";
const tracks = new Map();
let nativePort = null;

function connect() {
  if (nativePort) return;
  try {
    const port = browser.runtime.connectNative(HOST);
    nativePort = port;
    port.onMessage.addListener((response) => {
      if (!response.ok) console.warn("[RPC SoundCloud]", response.error);
    });
    port.onDisconnect.addListener(() => {
      console.warn("[RPC SoundCloud] Hôte déconnecté :", browser.runtime.lastError?.message || "");
      if (nativePort === port) nativePort = null;
    });
  } catch (error) {
    nativePort = null;
    console.warn("[RPC SoundCloud] Hôte introuvable", error);
  }
}

function publish() {
  const playing = [...tracks.values()].filter(track => track.playing && track.title);
  const current = playing.sort((a,b) => b.updatedAt - a.updatedAt)[0];
  const snapshot = current || {title:"",artist:"",url:"",cover:"",elapsed:0,playing:false};
  if (!nativePort) connect();
  try {
    nativePort?.postMessage({
      type:"track",
      title:snapshot.title,
      artist:snapshot.artist,
      url:snapshot.url,
      cover:snapshot.cover || "",
      elapsed:snapshot.elapsed,
      playing:Boolean(current)
    });
  } catch (error) {
    console.warn("[RPC SoundCloud] Envoi échoué :",error);
  }
}
browser.runtime.onMessage.addListener((snapshot,sender) => {
  if (sender.tab?.id === undefined || snapshot?.type !== "track") return;
  tracks.set(sender.tab.id,{...snapshot,updatedAt:Date.now()});
  publish();
});
browser.tabs.onRemoved.addListener(tabId => {if(tracks.delete(tabId))publish();});
browser.tabs.onUpdated.addListener((tabId,changeInfo) => {
  if (changeInfo.status === "loading" && tracks.delete(tabId)) publish();
});
connect();
