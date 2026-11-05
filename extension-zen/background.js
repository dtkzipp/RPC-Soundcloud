"use strict";

const HOST = "com.dtkzipp.rpc_soundcloud";
const tracks = new Map();
const biographyCache = new Map();
const inFlight = new Map();
const SUCCESS_CACHE_MS = 6 * 60 * 60 * 1000;
const FAILURE_CACHE_MS = 60 * 1000;
let nativePort = null;

function connect() {
  if (nativePort) return;
  try {
    const port = browser.runtime.connectNative(HOST);
    nativePort = port;
    port.onMessage.addListener(response => {
      if (!response.ok) console.warn("[RPC SoundCloud]", response.error);
    });
    port.onDisconnect.addListener(() => {
      console.warn("[RPC SoundCloud] Hôte déconnecté :", browser.runtime.lastError?.message || "");
      if (nativePort === port) nativePort = null;
    });
  } catch (error) {
    console.warn("[RPC SoundCloud] Hôte introuvable :", error);
    nativePort = null;
  }
}

function validSoundCloudUrl(input, profileOnly = false) {
  try {
    const url = new URL(input);
    if (url.protocol !== "https:" || url.hostname !== "soundcloud.com") return "";
    const segments = url.pathname.split("/").filter(Boolean);
    if (segments.length === 0 || segments.length > 4
      || (profileOnly && segments.length !== 1)) return "";
    return url.origin + url.pathname;
  } catch { return ""; }
}

function cleanBio(value) {
  if (typeof value !== "string") return "";
  return value.replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\s+/g, " ").trim().slice(0, 500);
}

// Extract a complete JSON array. A lazy regex ending at the first "];" can
// truncate SoundCloud's nested hydration data and silently lose descriptions.
function hydrationArray(script) {
  const marker = /window\.__sc_hydration\s*=\s*/g.exec(script);
  if (!marker) return null;
  const start = script.indexOf("[", marker.index + marker[0].length);
  if (start < 0) return null;
  let depth = 0, quoted = false, escaped = false;
  for (let i = start; i < script.length; i++) {
    const char = script[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') quoted = false;
    } else if (char === '"') {
      quoted = true;
    } else if (char === "[") {
      depth++;
    } else if (char === "]" && --depth === 0) {
      try { return JSON.parse(script.slice(start, i + 1)); }
      catch (error) { console.debug("[RPC SoundCloud] JSON hydration invalide :", error); return null; }
    }
  }
  return null;
}

function extractBio(html, expectedArtist = "") {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const candidates = [];
  const append = user => {
    if (!user || typeof user !== "object") return;
    const description = cleanBio(user.description);
    if (!description) return;
    const name = String(user.username || user.full_name || "");
    candidates.push({description, name});
  };

  for (const script of doc.querySelectorAll("script:not([src])")) {
    const content = script.textContent || "";
    if (!content.includes("window.__sc_hydration")) continue;
    const hydration = hydrationArray(content);
    if (!Array.isArray(hydration)) continue;
    for (const item of hydration) {
      if (item?.hydratable === "user") append(item.data);
      if (item?.hydratable === "sound") append(item.data?.user);
      if (item?.hydratable === "playlist") append(item.data?.user);
    }
  }

  if (expectedArtist && candidates.length > 1) {
    const matching = candidates.find(item =>
      item.name.toLocaleLowerCase() === expectedArtist.toLocaleLowerCase());
    if (matching) return matching.description;
  }
  if (candidates.length) return candidates[0].description;

  // Do not use Open Graph descriptions: they often contain generic promotional
  // text instead of the editable description displayed on an artist's profile.
  return "";
}

async function fetchPublicBio(url, artist) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(url, {
      credentials: "omit", redirect: "follow", signal: controller.signal
    });
    if (!response.ok) {
      console.debug("[RPC SoundCloud] Profil HTTP", response.status, url);
      return "";
    }
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return "";
    return extractBio(await response.text(), artist);
  } catch (error) {
    console.debug("[RPC SoundCloud] Bio non récupérée :", error);
    return "";
  } finally {
    clearTimeout(timeout);
  }
}

function biography(profileUrl, trackUrl, artist) {
  const profile = validSoundCloudUrl(profileUrl, true);
  const track = validSoundCloudUrl(trackUrl);
  const url = profile || track;
  if (!url) {
    console.debug("[RPC SoundCloud] Aucun lien pour récupérer la bio de", artist);
    return Promise.resolve("");
  }

  // Prefer the profile but also inspect track hydration: the track's
  // embedded user object often includes the real public description.
  const key = profile || track;
  const previous = biographyCache.get(key);
  if (previous && Date.now() - previous.time
    < (previous.bio ? SUCCESS_CACHE_MS : FAILURE_CACHE_MS))
    return Promise.resolve(previous.bio);
  if (inFlight.has(key)) return inFlight.get(key);

  const promise = (async () => {
    let bio = profile ? await fetchPublicBio(profile, artist) : "";
    if (!bio && track) bio = await fetchPublicBio(track, artist);
    biographyCache.set(key, {bio, time: Date.now()});
    console.info("[RPC SoundCloud] Bio", bio ? "récupérée" : "indisponible",
      "pour", artist, bio ? "(" + bio.length + " caractères)" : "");
    return bio;
  })().finally(() => inFlight.delete(key));
  inFlight.set(key, promise);
  return promise;
}

function publish() {
  const playing = [...tracks.values()].filter(track => track.playing && track.title);
  const current = playing.sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const song = current || {
    title: "", artist: "", url: "", artistUrl: "", bio: "",
    cover: "", elapsed: 0, playing: false
  };
  if (!nativePort) connect();
  try {
    nativePort?.postMessage({
      type: "track", title: song.title, artist: song.artist,
      url: song.url, artistUrl: song.artistUrl || "",
      bio: song.bio || "", cover: song.cover || "",
      elapsed: song.elapsed, playing: Boolean(current)
    });
  } catch (error) {
    console.warn("[RPC SoundCloud] Envoi échoué :", error);
  }
}

browser.runtime.onMessage.addListener((snapshot, sender) => {
  const tabId = sender.tab?.id;
  if (tabId === undefined || snapshot?.type !== "track") return;
  const old = tracks.get(tabId);
  const profile = validSoundCloudUrl(snapshot.artistUrl, true);
  const trackUrl = validSoundCloudUrl(snapshot.url);
  const key = profile + "|" + trackUrl + "|" + snapshot.artist;
  const record = {
    ...snapshot, artistUrl: profile,
    bio: old?.bioKey === key ? (old.bio || "") : "",
    bioKey: key, updatedAt: Date.now()
  };
  tracks.set(tabId, record);
  publish();

  if (!snapshot.playing || (!profile && !trackUrl)
    || (old?.bioKey === key && old?.bio)) return;

  biography(profile, trackUrl, snapshot.artist).then(bio => {
    const latest = tracks.get(tabId);
    if (!latest || latest.bioKey !== key || !latest.playing
      || latest.bio === bio) return;
    latest.bio = bio;
    publish();
  }).catch(error => console.warn("[RPC SoundCloud] Bio :", error));
});

browser.tabs.onRemoved.addListener(tabId => {
  if (tracks.delete(tabId)) publish();
});
browser.tabs.onUpdated.addListener((tabId, change) => {
  if (change.status === "loading" && tracks.delete(tabId)) publish();
});
connect();
