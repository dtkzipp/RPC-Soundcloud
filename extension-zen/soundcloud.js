"use strict";
const browser = globalThis.browser;
// Track metadata from SoundCloud's bottom playback bar.
let previous = "";
let lastCompleteTrack = null;
let lastCompleteAt = 0;

function find(...selectors) {
  for (const selector of selectors) {
    const result = document.querySelector(selector);
    if (result) return result;
  }
  return null;
}
function text(node) {
  return (node?.getAttribute?.("title") || node?.textContent || "").trim();
}
function parseClock(value) {
  const matches = String(value || "").match(/\d+/g);
  if (!matches || matches.length > 3) return null;
  const numbers = matches.map(Number);
  if (numbers.some((n) => !Number.isFinite(n))) return null;
  return numbers.reduce((total, part) => total * 60 + part, 0);
}
function timeFrom(selectors) {
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (!element) continue;
    for (const candidate of [
      element.getAttribute("aria-label"),
      element.getAttribute("title"),
      element.textContent,
    ]) {
      const value = parseClock(candidate);
      if (value !== null) return value;
    }
  }
  return null;
}
function playbackTimes() {
  const elapsed =
    timeFrom([
      ".playbackTimeline__timePassed span[aria-hidden=true]",
      ".playbackTimeline__timePassed",
      "[class*=playbackTimeline__timePassed]",
    ]) ?? 0;
  const duration = timeFrom([
    ".playbackTimeline__duration span[aria-hidden=true]",
    ".playbackTimeline__duration",
    "[class*=playbackTimeline__duration]",
  ]);
  return {
    elapsed: Math.max(0, elapsed),
    duration:
      duration !== null && duration > 0 && duration <= 86400 ? duration : 0,
  };
}
function soundcloudUrl(candidate, profile = false) {
  try {
    const url = new URL(candidate, location.origin);
    if (url.protocol !== "https:" || url.hostname !== "soundcloud.com")
      return "";
    if (profile && !/^\/[^/]+\/?$/.test(url.pathname)) return "";
    return url.origin + url.pathname;
  } catch {
    return "";
  }
}
function safeArtwork(candidate) {
  if (!candidate || typeof candidate !== "string") return "";
  try {
    const url = new URL(candidate, location.href);
    if (url.protocol !== "https:") return "";
    const host = url.hostname.toLowerCase();
    if (!(
      host === "sndcdn.com" ||
      host.endsWith(".sndcdn.com") ||
      host === "soundcloud.com" ||
      host.endsWith(".soundcloud.com")
    ))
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
function extractCssImage(value) {
  return value?.match(/url\(\s*(['"]?)(.*?)\1\s*\)/i)?.[2] || "";
}
function artworkUrl() {
  const badge = find(
    ".playbackSoundBadge__avatar",
    ".playbackSoundBadge__artwork",
    ".playbackSoundBadge__avatarImage",
    ".playbackSoundBadge .sc-artwork",
  );
  if (!badge) return "";
  const candidates = [
    badge,
    ...badge.querySelectorAll("img, [style], .sc-artwork, .image__full"),
  ];
  for (const element of candidates) {
    const img = element instanceof HTMLImageElement ? element : null;
    const sources = [
      img?.currentSrc,
      img?.src,
      img?.getAttribute("src"),
      img?.getAttribute("data-src"),
      extractCssImage(element.style?.backgroundImage),
      extractCssImage(getComputedStyle(element).backgroundImage),
    ];
    for (const source of sources) {
      const cover = safeArtwork(source);
      if (cover) return cover;
    }
  }
  return "";
}
function capture() {
  const titleElement = find(
    ".playbackSoundBadge__titleLink",
    ".playbackSoundBadge__title a",
    ".playbackSoundBadge__title",
  );
  const artistElement = find(
    ".playbackSoundBadge__lightLink",
    ".playbackSoundBadge__artistLink",
    ".playbackSoundBadge__titleContextContainer .sc-link-light",
  );
  const play = find(".playControl", ".playControls__play");
  const title = text(titleElement);
  const trackLink =
    titleElement?.closest?.("a")?.href || titleElement?.href || "";
  const artistLink =
    artistElement?.closest?.("a")?.href || artistElement?.href || "";
  const playing = Boolean(
    play?.classList.contains("playing") ||
    play?.getAttribute("aria-label")?.toLowerCase().includes("pause") ||
    play?.getAttribute("title")?.toLowerCase().includes("pause"),
  );

  const times = playbackTimes();
  return {
    type: "track",
    title: title.slice(0, 250),
    artist: text(artistElement).slice(0, 250),
    url: soundcloudUrl(trackLink),
    artistUrl: soundcloudUrl(artistLink, true),
    cover: artworkUrl(),
    playing: playing && Boolean(title),
    playerActive: playing,
    elapsed: times.elapsed,
    duration: times.duration,
  };
}
function update() {
  let snapshot = capture();
  // During SPA navigation the player can remain active while the new title
  // and artwork temporarily disappear. Keep the last complete song for up
  // to three seconds, but never disguise an actual pause.
  if (snapshot.title && snapshot.playing) {
    lastCompleteTrack = snapshot;
    lastCompleteAt = Date.now();
  } else if (
    !snapshot.title &&
    snapshot.playerActive &&
    lastCompleteTrack &&
    Date.now() - lastCompleteAt < 3000
  ) {
    snapshot = { ...lastCompleteTrack };
  } else if (!snapshot.playerActive) {
    lastCompleteTrack = null;
  }
  const fingerprint = JSON.stringify(snapshot);
  if (fingerprint === previous) return;
  previous = fingerprint;
  browser.runtime.sendMessage(snapshot).catch(() => {});
}
browser.runtime.onMessage.addListener((message) => {
  if (message?.type === "request-snapshot") {
    previous = "";
    update();
  }
});

const observer = new MutationObserver(() => {
  // Keep pause/resume accurate even if SoundCloud is in a background tab.
  update();
});
observer.observe(document.documentElement, {
  subtree: true,
  childList: true,
  attributes: true,
  attributeFilter: ["class", "title", "aria-label", "href", "style", "src"],
});
setInterval(update, 3000);
document.addEventListener("visibilitychange", update);
window.addEventListener("pagehide", () => {
  browser.runtime
    .sendMessage({
      type: "track",
      title: "",
      artist: "",
      url: "",
      artistUrl: "",
      cover: "",
      playing: false,
      elapsed: 0,
      duration: 0,
    })
    .catch(() => {});
});
update();
