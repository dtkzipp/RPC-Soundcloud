"use strict";

const browser = globalThis.browser;

const HOST = "com.dtkzipp.rpc_soundcloud";
const tracks = new Map();
const biographyCache = new Map();
const inFlight = new Map();
const SUCCESS_CACHE_MS = 6 * 60 * 60 * 1000;
const FAILURE_CACHE_MS = 60 * 1000;
let nativePort = null;
let publishTimer = null;
let lastSentFingerprint = "";
let lastSendAt = 0;
let retryAfter = 0;
let lastNativeError = "";
let lastSentElapsed = 0;
let connectionState = "disconnected";
let hostState = "checking";
const recentEvents = [];
let currentTitle = "";
function recordEvent(message) {
  const stamp = new Date().toLocaleTimeString("fr-FR", { hour12: false });
  recentEvents.push(stamp + "  " + String(message).slice(0, 220));
  if (recentEvents.length > 25) recentEvents.shift();
}

function connect() {
  if (nativePort) return;

  hostState = "checking";
  connectionState = "connecting";

  try {
    const port = browser.runtime.connectNative(HOST);

    nativePort = port;

    recordEvent("Connecting to Windows companion...");

    port.onMessage.addListener((response) => {
      if (nativePort !== port) return;

      hostState = "available";

      if (!response.ok) {
        lastNativeError = response.error || "Discord unavailable";
        connectionState = "error";

        recordEvent(lastNativeError);

        retryAfter = Date.now() + 3000;

        console.warn("[RPC SoundCloud]", lastNativeError);
      } else {
        lastNativeError = "";

        const nextState = response.connected ? "connected" : "connecting";

        if (nextState !== connectionState) {
          recordEvent(
            response.connected ? "Discord connected" : "Waiting for Discord",
          );
        }

        connectionState = nextState;
      }
    });

    port.onDisconnect.addListener(() => {
      const error =
        port.error?.message ||
        browser.runtime.lastError?.message ||
        "Windows companion disconnected";

      if (nativePort !== port) return;

      nativePort = null;
      hostState = "unavailable";
      connectionState = "disconnected";
      lastNativeError = error;
      lastSentFingerprint = "";
      retryAfter = Date.now() + 2000;

      recordEvent(error);

      console.warn("[RPC SoundCloud]", error);
    });
  } catch (error) {
    nativePort = null;
    hostState = "unavailable";
    connectionState = "error";
    lastNativeError = String(error);
    retryAfter = Date.now() + 2000;

    recordEvent(lastNativeError);

    console.warn("[RPC SoundCloud]", error);
  }
}

function validSoundCloudUrl(input, profileOnly = false) {
  try {
    const url = new URL(input);
    if (url.protocol !== "https:" || url.hostname !== "soundcloud.com")
      return "";
    const segments = url.pathname.split("/").filter(Boolean);
    if (
      segments.length === 0 ||
      segments.length > 4 ||
      (profileOnly && segments.length !== 1)
    )
      return "";
    return url.origin + url.pathname;
  } catch {
    return "";
  }
}

function cleanBio(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500);
}

// Extract a complete JSON array. A lazy regex ending at the first "];" can
// truncate SoundCloud's nested hydration data and silently lose descriptions.
function hydrationArray(script) {
  const marker = /window\.__sc_hydration\s*=\s*/g.exec(script);
  if (!marker) return null;
  const start = script.indexOf("[", marker.index + marker[0].length);
  if (start < 0) return null;
  let depth = 0,
    quoted = false,
    escaped = false;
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
      try {
        return JSON.parse(script.slice(start, i + 1));
      } catch (error) {
        console.debug("[RPC SoundCloud] JSON hydration invalide :", error);
        return null;
      }
    }
  }
  return null;
}

function safeAvatar(input) {
  try {
    const url = new URL(input);
    const host = url.hostname.toLowerCase();
    if (
      url.protocol !== "https:" ||
      !(host === "sndcdn.com" || host.endsWith(".sndcdn.com")) ||
      url.href.length > 300
    )
      return "";
    url.pathname = url.pathname.replace(
      /-t(?:50x50|67x67|120x120|200x200|300x300)(?=\.)/i,
      "-t500x500",
    );
    return url.href;
  } catch {
    return "";
  }
}

const emptyProfile = () => ({ bio: "", avatar: "" });

function extractProfile(html, expectedArtist = "") {
  // Extract only inline script bodies: the hydration parser handles the JSON.
  const scripts = [
    ...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi),
  ].map((match) => match[1]);
  const candidates = [];
  const append = (user) => {
    if (!user || typeof user !== "object") return;
    const bio = cleanBio(user.city);
    const avatar = safeAvatar(user.avatar_url);
    if (!bio && !avatar) return;
    const name = String(user.username || user.full_name || "");
    candidates.push({ bio, avatar, name });
  };

  for (const content of scripts) {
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
    const matching = candidates.find(
      (item) =>
        item.name.toLocaleLowerCase() === expectedArtist.toLocaleLowerCase(),
    );
    if (matching) return { bio: matching.bio, avatar: matching.avatar };
  }
  if (candidates.length)
    return { bio: candidates[0].bio, avatar: candidates[0].avatar };

  // Do not use Open Graph descriptions: they often contain generic promotional
  // text instead of the editable city shown on an artist's profile.
  return emptyProfile();
}

async function fetchPublicProfile(url, artist) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(url, {
      credentials: "omit",
      redirect: "follow",
      signal: controller.signal,
    });
    if (!response.ok) {
      console.debug("[RPC SoundCloud] Profil HTTP", response.status, url);
      return emptyProfile();
    }
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return emptyProfile();
    return extractProfile(await response.text(), artist);
  } catch (error) {
    console.debug("[RPC SoundCloud] Bio non récupérée :", error);
    return emptyProfile();
  } finally {
    clearTimeout(timeout);
  }
}

function artistProfile(profileUrl, trackUrl, artist) {
  const profile = validSoundCloudUrl(profileUrl, true);
  const track = validSoundCloudUrl(trackUrl);
  const url = profile || track;
  if (!url) {
    console.debug(
      "[RPC SoundCloud] Aucun lien pour récupérer la bio de",
      artist,
    );
    return Promise.resolve(emptyProfile());
  }

  // Prefer the profile but also inspect track hydration: the track's
  // embedded user object often includes the public profile city.
  const key = profile || track;
  const previous = biographyCache.get(key);
  if (
    previous &&
    Date.now() - previous.time <
      (previous.profile.bio || previous.profile.avatar
        ? SUCCESS_CACHE_MS
        : FAILURE_CACHE_MS)
  )
    return Promise.resolve(previous.profile);
  if (inFlight.has(key)) return inFlight.get(key);

  const promise = (async () => {
    let result = profile
      ? await fetchPublicProfile(profile, artist)
      : emptyProfile();
    if ((!result.bio || !result.avatar) && track) {
      const fallback = await fetchPublicProfile(track, artist);
      result = {
        bio: result.bio || fallback.bio,
        avatar: result.avatar || fallback.avatar,
      };
    }
    biographyCache.set(key, { profile: result, time: Date.now() });
    console.info(
      "[RPC SoundCloud] Profil",
      artist,
      "ville:",
      Boolean(result.bio),
      "avatar:",
      Boolean(result.avatar),
    );
    return result;
  })().finally(() => inFlight.delete(key));
  inFlight.set(key, promise);
  return promise;
}

// Coalesce rapid player transitions. SoundCloud briefly reports missing
// artwork/title while navigating; do not clear Discord in that transient state.
function publish() {
  if (publishTimer !== null) clearTimeout(publishTimer);
  const hasSong = [...tracks.values()].some((t) => t.playing && t.title);
  publishTimer = setTimeout(
    () => {
      publishTimer = null;
      publishNow();
    },
    hasSong ? 950 : 1800,
  );
}
function publishNow() {
  const playing = [...tracks.values()].filter(
    (track) => track.playing && track.title,
  );
  const current = playing.sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const song = current || {
    title: "",
    artist: "",
    url: "",
    artistUrl: "",
    bio: "",
    avatar: "",
    cover: "",
    elapsed: 0,
    duration: 0,
    playing: false,
  };
  const nextTitle = current
    ? song.title + " — " + (song.artist || "SoundCloud")
    : "";
  if (nextTitle !== currentTitle) {
    currentTitle = nextTitle;
    recordEvent(nextTitle ? "Morceau : " + nextTitle : "Lecture arretee");
  }
  const payload = {
    type: "track",
    title: song.title,
    artist: song.artist,
    url: song.url,
    artistUrl: song.artistUrl || "",
    bio: song.bio || "",
    avatar: song.avatar || "",
    cover: song.cover || "",
    elapsed: song.elapsed,
    duration: song.duration || 0,
    playing: Boolean(current),
  };
  // Avoid needless Discord RPC calls if the only difference is a one-second
  // playhead tick. The host still receives a periodic refresh for recovery.
  const fingerprint = JSON.stringify({ ...payload, elapsed: 0 });
  const now = Date.now();
  const expectedElapsed = lastSentElapsed + (now - lastSendAt) / 1000;
  const seeked =
    Boolean(current) &&
    fingerprint === lastSentFingerprint &&
    lastSendAt > 0 &&
    Math.abs(song.elapsed - expectedElapsed) > 4;
  if (
    now < retryAfter ||
    (fingerprint === lastSentFingerprint &&
      !seeked &&
      now - lastSendAt < 5000 &&
      !lastNativeError)
  )
    return;
  if (!nativePort) connect();
  if (!nativePort) return;
  try {
    nativePort.postMessage(payload);
    lastSentFingerprint = fingerprint;
    lastSendAt = now;
    lastSentElapsed = song.elapsed || 0;
  } catch (error) {
    nativePort = null;
    lastSentFingerprint = "";
    retryAfter = now + 2000;
    connectionState = "error";
    hostState = "unavailable";
    lastNativeError = String(error);
    recordEvent("Envoi impossible : " + String(error));
    console.warn("[RPC SoundCloud] Envoi échoué :", error);
  }
}

browser.runtime.onMessage.addListener((message, sender) => {
  if (message?.type === "get-status") {
    return Promise.resolve({
      host: hostState,
      connection: connectionState,
      track: currentTitle,
      error: lastNativeError,
      events: recentEvents.slice(),
    });
  }

  if (message?.type === "force-sync") {
    retryAfter = 0;
    lastSentFingerprint = "";

    if (!nativePort) {
      connect();
    }

    recoverSoundCloudTabs();
    publishNow();

    return Promise.resolve({
      ok: true,
    });
  }
});

browser.runtime.onMessage.addListener((snapshot, sender) => {
  const tabId = sender.tab?.id;
  if (tabId === undefined || snapshot?.type !== "track") return;
  const old = tracks.get(tabId);
  const profile = validSoundCloudUrl(snapshot.artistUrl, true);
  const trackUrl = validSoundCloudUrl(snapshot.url);
  const key = profile + "|" + trackUrl + "|" + snapshot.artist;
  const record = {
    ...snapshot,
    artistUrl: profile,
    bio: old?.bioKey === key ? old.bio || "" : "",
    avatar: old?.bioKey === key ? old.avatar || "" : "",
    bioKey: key,
    updatedAt: Date.now(),
  };
  tracks.set(tabId, record);
  publish();

  if (
    !snapshot.playing ||
    (!profile && !trackUrl) ||
    (old?.bioKey === key && old?.bio && old?.avatar)
  )
    return;

  artistProfile(profile, trackUrl, snapshot.artist)
    .then((result) => {
      const latest = tracks.get(tabId);
      if (
        !latest ||
        latest.bioKey !== key ||
        !latest.playing ||
        (latest.bio === result.bio && latest.avatar === result.avatar)
      )
        return;
      latest.bio = result.bio;
      latest.avatar = result.avatar;
      publish();
    })
    .catch((error) => console.warn("[RPC SoundCloud] Profil :", error));
});

browser.tabs.onRemoved.addListener((tabId) => {
  if (tracks.delete(tabId)) publish();
});
browser.tabs.onUpdated.addListener((tabId, change) => {
  if (change.status === "loading" && tracks.delete(tabId)) publish();
});
connect();

// Keep the connection alive and retry automatically if the native host or
// Discord was unavailable. Re-publishing lets the host detect Discord restarts.
setInterval(() => {
  const now = Date.now();
  for (const [tabId, track] of tracks) {
    if (now - track.updatedAt > 120000) tracks.delete(tabId);
  }
  if (publishTimer === null) publishNow();
}, 5000);

// Temporary and permanently installed add-ons both recover open SoundCloud tabs
// after the extension background context is restarted.
function recoverSoundCloudTabs() {
  browser.tabs
    .query({ url: "*://soundcloud.com/*" })
    .then((tabs) => {
      for (const tab of tabs) {
        if (tab.id !== undefined)
          browser.tabs
            .sendMessage(tab.id, { type: "request-snapshot" })
            .catch(() => {});
      }
    })
    .catch(() => {});
}
recoverSoundCloudTabs();

// Periodically recover SoundCloud tabs and restore the native connection.
if (browser.alarms) {
  browser.alarms.create("rpc-soundcloud-heartbeat", { periodInMinutes: 1 });
  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name !== "rpc-soundcloud-heartbeat") return;
    recoverSoundCloudTabs();
    if (!nativePort && Date.now() >= retryAfter) connect();
    publishNow();
  });
}

browser.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    browser.tabs
      .create({
        url: browser.runtime.getURL("setup.html"),
      })
      .catch(console.error);
  }
});
