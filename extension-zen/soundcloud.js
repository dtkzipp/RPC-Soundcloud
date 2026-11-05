"use strict";
// Read the currently playing SoundCloud track from the visible footer player.
// SoundCloud changes its markup occasionally; keep selectors grouped here.
let previous = "";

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

function seconds() {
  const node = find(
    ".playbackTimeline__timePassed span[aria-hidden=true]",
    ".playbackTimeline__timePassed",
    "[class*=playbackTimeline__timePassed]"
  );
  const matches = (node?.textContent || "0:00").match(/\d+/g) || [];
  return matches.map(Number).reduce((total, value) => total * 60 + value, 0);
}

function safeArtwork(candidate) {
  if (!candidate || typeof candidate !== "string") return "";
  try {
    const url = new URL(candidate, location.href);
    if (url.protocol !== "https:") return "";
    // Do not send arbitrary third-party image URLs to Discord.
    const host = url.hostname.toLowerCase();
    if (!(host === "sndcdn.com" || host.endsWith(".sndcdn.com")
        || host === "soundcloud.com" || host.endsWith(".soundcloud.com"))) return "";
    // The playback artwork often uses a tiny thumbnail. Request the 500px cover.
    url.pathname = url.pathname.replace(/-t(?:50x50|67x67|120x120|200x200|300x300)(?=\.)/i, "-t500x500");
    return url.href;
  } catch {
    return "";
  }
}

function extractCssImage(value) {
  const match = value?.match(/url\(\s*(['"]?)(.*?)\1\s*\)/i);
  return match?.[2] || "";
}

function artworkUrl() {
  // The player badge holds the CURRENT track's artwork, not the page's artwork.
  const badge = find(".playbackSoundBadge__avatar", ".playbackSoundBadge__artwork",
    ".playbackSoundBadge__avatarImage", ".playbackSoundBadge .sc-artwork");
  if (!badge) return "";

  const candidates = [badge, ...badge.querySelectorAll("img, [style], .sc-artwork, .image__full")];
  for (const element of candidates) {
    const img = element instanceof HTMLImageElement ? element : null;
    const sources = [
      img?.currentSrc, img?.src, img?.getAttribute("src"),
      img?.getAttribute("data-src"),
      extractCssImage(element.style?.backgroundImage),
      extractCssImage(getComputedStyle(element).backgroundImage)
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
    ".playbackSoundBadge__title"
  );
  const artistElement = find(
    ".playbackSoundBadge__lightLink",
    ".playbackSoundBadge__artistLink",
    ".playbackSoundBadge__titleContextContainer .sc-link-light"
  );
  const play = find(".playControl", ".playControls__play");
  const link = titleElement?.closest?.("a")?.href || titleElement?.href || "";
  const title = text(titleElement);
  const playing = Boolean(
    play?.classList.contains("playing")
    || play?.getAttribute("aria-label")?.toLowerCase().includes("pause")
    || play?.getAttribute("title")?.toLowerCase().includes("pause")
  );

  return {
    type: "track",
    title: title.slice(0, 250),
    artist: text(artistElement).slice(0, 250),
    url: link.startsWith("https://soundcloud.com/") ? link : "",
    cover: artworkUrl(),
    playing: playing && Boolean(title),
    elapsed: seconds()
  };
}

function update() {
  const snapshot = capture();
  const fingerprint = JSON.stringify(snapshot);
  if (fingerprint === previous) return;
  previous = fingerprint;
  browser.runtime.sendMessage(snapshot).catch(() => {});
}

const observer = new MutationObserver(() => {
  if (document.visibilityState === "visible") update();
});
observer.observe(document.documentElement, {
  subtree: true,
  childList: true,
  attributes: true,
  attributeFilter: ["class", "title", "aria-label", "href", "style", "src"]
});
setInterval(update, 3000);
document.addEventListener("visibilitychange", update);
window.addEventListener("pagehide", () => {
  browser.runtime.sendMessage({
    type: "track", title: "", artist: "", url: "", cover: "",
    playing: false, elapsed: 0
  }).catch(() => {});
});
update();
