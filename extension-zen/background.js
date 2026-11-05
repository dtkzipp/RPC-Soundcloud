"use strict";
const HOST = "com.dtkzipp.rpc_soundcloud";
const tracks = new Map();
const biographyCache = new Map();
const CACHE_MS = 6 * 60 * 60 * 1000;
let nativePort = null;

function connect() {
  if (nativePort) return;
  try {
    const port = browser.runtime.connectNative(HOST);
    nativePort = port;
    port.onMessage.addListener(response => {
      if (!response.ok) console.warn("[RPC SoundCloud]",response.error);
    });
    port.onDisconnect.addListener(() => {
      console.warn("[RPC SoundCloud] Hôte déconnecté :",browser.runtime.lastError?.message || "");
      if (nativePort === port) nativePort = null;
    });
  } catch (error) {
    nativePort = null;
    console.warn("[RPC SoundCloud] Hôte introuvable",error);
  }
}

function safeProfile(urlString) {
  try {
    const url = new URL(urlString);
    if (url.protocol !== "https:" || url.hostname !== "soundcloud.com"
      || !/^\/[^/]+\/?$/.test(url.pathname)) return "";
    return url.origin + url.pathname;
  } catch { return ""; }
}

function cleanBio(value) {
  if (typeof value !== "string") return "";
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
function extractBio(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");

  // SoundCloud exposes the profile's real "description" (the line below the
  // display name) in the public user object embedded in page hydration.
  // Unlike Open Graph descriptions, this is the artist's own profile bio.
  for (const script of doc.querySelectorAll("script")) {
    const value = script.textContent || "";
    const marker = value.match(/window\.__sc_hydration\s*=\s*(\[[\s\S]*?\]);?/);
    if (!marker) continue;
    try {
      const items = JSON.parse(marker[1]);
      for (const item of items) {
        if (item?.hydratable !== "user" || !item?.data) continue;
        const bio = cleanBio(item.data.description);
        if (bio) return bio;
      }
    } catch (error) {
      console.debug("[RPC SoundCloud] Hydration non analysable :", error);
    }
  }

  // Some public pages include structured profile JSON instead.
  for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const json = JSON.parse(script.textContent);
      const entries = Array.isArray(json) ? json : [json];
      for (const entry of entries) {
        if (!entry || !/Person|MusicGroup|ProfilePage/i.test(String(entry["@type"] || "")))
          continue;
        const bio = cleanBio(entry.description);
        if (bio) return bio;
      }
    } catch { /* Unparseable metadata does not affect music playback. */ }
  }
  // Avoid og:description: it often contains generic promotional text rather
  // than the artist's editable profile biography.
  return "";
}

async function biography(profileUrl) {
  const url = safeProfile(profileUrl);
  if (!url) return "";
  const old = biographyCache.get(url);
  if (old && Date.now() - old.time < CACHE_MS) return old.bio;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  let bio = "";
  try {
    // Only retrieve public metadata for this artist; never send cookies.
    const response = await fetch(url,{
      credentials:"omit",redirect:"follow",signal:controller.signal
    });
    if (response.ok && (response.headers.get("content-type") || "").includes("text/html"))
      bio = extractBio(await response.text());
  } catch (error) {
    console.debug("[RPC SoundCloud] Bio indisponible :",error);
  } finally {
    clearTimeout(timer);
  }
  bio = bio.replace(/\s+/g," ").trim().slice(0,900);
  biographyCache.set(url,{bio,time:Date.now()});
  return bio;
}

function publish() {
  const active = [...tracks.values()].filter(track => track.playing && track.title);
  const current = active.sort((a,b) => b.updatedAt - a.updatedAt)[0];
  const snapshot = current || {title:"",artist:"",url:"",artistUrl:"",bio:"",
    cover:"",elapsed:0,playing:false};
  if (!nativePort) connect();
  try {
    nativePort?.postMessage({
      type:"track",title:snapshot.title,artist:snapshot.artist,url:snapshot.url,
      artistUrl:snapshot.artistUrl || "",bio:snapshot.bio || "",
      cover:snapshot.cover || "",elapsed:snapshot.elapsed,playing:Boolean(current)
    });
  } catch (error) {
    console.warn("[RPC SoundCloud] Envoi échoué :",error);
  }
}

browser.runtime.onMessage.addListener((snapshot,sender) => {
  const tabId = sender.tab?.id;
  if (tabId === undefined || snapshot?.type !== "track") return;
  const old = tracks.get(tabId);
  const profile = safeProfile(snapshot.artistUrl);
  const key = profile + "|" + snapshot.artist;
  const track = {...snapshot,artistUrl:profile,
    bio:old?.bioKey === key ? (old.bio || "") : "",
    bioKey:key,updatedAt:Date.now()};
  tracks.set(tabId,track);
  publish();

  if (snapshot.playing && profile && (!old || old.bioKey !== key || !old.bio)) {
    biography(profile).then(bio => {
      const latest = tracks.get(tabId);
      if (!latest || latest.bioKey !== key || !latest.playing) return;
      latest.bio = bio;
      publish();
    });
  }
});
browser.tabs.onRemoved.addListener(tabId => {if (tracks.delete(tabId)) publish();});
browser.tabs.onUpdated.addListener((tabId,changeInfo) => {
  if (changeInfo.status === "loading" && tracks.delete(tabId)) publish();
});
connect();
