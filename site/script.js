"use strict";

const blockedEvents = [
  "copy",
  "cut",
  "contextmenu",
  "dragstart",
  "selectstart",
];

blockedEvents.forEach((event) => {
  document.addEventListener(event, (e) => {
    e.preventDefault();
  });
});

document.addEventListener("keydown", (e) => {
  if (
    (e.ctrlKey || e.metaKey) &&
    ["a", "c", "x", "s", "u"].includes(e.key.toLowerCase())
  ) {
    e.preventDefault();
  }
});

/* Discord Rich Presence preview */

function initPresencePreview() {
  const preview = document.getElementById("rpc-preview");

  if (!preview) return;

  const tracks = [
    {
      title: "LOT OF ME",
      artist: "Lil Tecca",
      cover: "./assets/covers/we-love-you-tecca.webp",
      avatar: "./assets/artists/lil-tecca.webp",
      duration: 123,
    },
    {
      title: "regarde mes mains j'étais obligé de trap",
      artist: "Lester",
      cover: "./assets/covers/lester.webp",
      avatar: "./assets/artists/lester.webp",
      duration: 93,
    },
    {
      title: "Who Knows",
      artist: "Daniel Caesar",
      cover: "./assets/covers/who-knows.webp",
      avatar: "./assets/artists/daniel-caesar.webp",
      duration: 226,
    },
    {
      title: "Cum Say Henlo",
      artist: "GPF & S3RL",
      cover: "./assets/covers/cum-say-henlo.webp",
      avatar: "./assets/artists/gpf.webp",
      duration: 228,
    },
    {
      title: "two faced",
      artist: "purc",
      cover: "./assets/covers/two-faced.webp",
      avatar: "./assets/artists/purc.webp",
      duration: 356,
    },
  ];

  const title = document.getElementById("preview-title");
  const artist = document.getElementById("preview-artist");
  const cover = document.getElementById("preview-cover");
  const avatar = document.getElementById("preview-avatar");
  const progress = document.getElementById("preview-progress");
  const elapsed = document.getElementById("preview-elapsed");
  const duration = document.getElementById("preview-duration");
  const previous = document.getElementById("preview-previous");
  const next = document.getElementById("preview-next");
  const counter = document.getElementById("preview-counter");

  let currentIndex = 0;
  let startedAt = Date.now();

  let trackAnimations = [];

  function animateTrackChange() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    trackAnimations.forEach((animation) => animation.cancel());

    const artwork = preview.querySelector(".artwork");
    const trackInfo = preview.querySelector(".track-info");

    trackAnimations = [artwork, trackInfo].map((element, index) =>
      element.animate(
        [
          {
            opacity: 0,
            transform: "translateY(7px)",
          },
          {
            opacity: 1,
            transform: "translateY(0)",
          },
        ],
        {
          duration: 450,
          delay: index * 45,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "backwards",
        },
      ),
    );
  }

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remaining = Math.floor(seconds % 60);

    return (
      String(minutes).padStart(2, "0") +
      ":" +
      String(remaining).padStart(2, "0")
    );
  }

  function prepareImage(element, source, alt) {
    element.hidden = true;
    element.alt = alt;
    element.src = source;

    if (element.complete && element.naturalWidth > 0) {
      element.hidden = false;
    }
  }

  [cover, avatar].forEach((image) => {
    image.addEventListener("load", () => {
      image.hidden = false;
    });

    image.addEventListener("error", () => {
      image.hidden = true;
    });
  });

  function preloadImages() {
    tracks.forEach((track) => {
      const coverImage = new Image();
      const avatarImage = new Image();

      coverImage.src = track.cover;
      avatarImage.src = track.avatar;
    });
  }

  function loadTrack(index, position = 0) {
    currentIndex = ((index % tracks.length) + tracks.length) % tracks.length;

    const track = tracks[currentIndex];

    title.textContent = track.title;
    title.title = track.title;
    artist.textContent = track.artist;

    prepareImage(cover, track.cover, `${track.title} cover`);
    prepareImage(avatar, track.avatar, track.artist);

    duration.textContent = formatTime(track.duration);
    counter.textContent = `${currentIndex + 1} / ${tracks.length}`;

    startedAt = Date.now() - position * 1000;

    progress.style.transition = "none";

    updateProgress();
    animateTrackChange();

    requestAnimationFrame(() => {
      progress.style.removeProperty("transition");
    });
  }

  function updateProgress() {
    const track = tracks[currentIndex];

    const position = Math.max(0, (Date.now() - startedAt) / 1000);

    if (position >= track.duration) {
      loadTrack(currentIndex + 1);
      return;
    }

    elapsed.textContent = formatTime(position);

    progress.style.width = `${(position / track.duration) * 100}%`;
  }

  previous.addEventListener("click", () => {
    loadTrack(currentIndex - 1);
  });

  next.addEventListener("click", () => {
    loadTrack(currentIndex + 1);
  });

  preloadImages();
  loadTrack(0, 24);

  setInterval(updateProgress, 250);
}

initPresencePreview();


async function initInstallerChecksum() {
  const value = document.getElementById("installer-checksum");
  const button = document.getElementById("copy-checksum");
  const feedback = document.getElementById("checksum-feedback");
  const download = document.getElementById("windows-download");
  const label = document.getElementById("windows-download-label");
  const meta = document.getElementById("windows-release-meta");
  const releaseLink = document.getElementById("windows-release-link");
  if (!value || !button || !feedback || !download || !label || !meta || !releaseLink) return;

  const repository = "dtkzipp/RPC-Soundcloud";
  const filename = "RPC-SoundCloud-Setup.exe";
  const releases = "https://github.com/" + repository + "/releases";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(
      "https://api.github.com/repos/" + repository + "/releases?per_page=30",
      { headers: { Accept: "application/vnd.github+json" }, signal: controller.signal, credentials: "omit" }
    );
    if (!response.ok) throw new Error("Release metadata unavailable");
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("Invalid release metadata");
    const candidates = data
      .filter((release) => !release.draft && !release.prerelease &&
        /^windows-v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(release.tag_name))
      .map((release) => ({
        release,
        version: release.tag_name.slice(9).split(".").map(Number),
      }))
      .filter(({ version }) => version.every(Number.isSafeInteger))
      .sort((a, b) => b.version[0] - a.version[0] ||
        b.version[1] - a.version[1] || b.version[2] - a.version[2]);
    if (!candidates.length) throw new Error("No stable Windows release");
    const { release, version } = candidates[0];
    const installer = release.assets.find((asset) => asset.name === filename && asset.state === "uploaded");
    const checksumFile = release.assets.find((asset) => asset.name === filename + ".sha256" && asset.state === "uploaded");
    if (!installer || !checksumFile || !/^sha256:[a-f0-9]{64}$/i.test(installer.digest || "") ||
        !Number.isSafeInteger(installer.size) || installer.size <= 0) {
      throw new Error("Incomplete Windows release");
    }

    const checksum = installer.digest.slice(7).toUpperCase();
    const tag = encodeURIComponent(release.tag_name);
    download.href = releases + "/download/" + tag + "/" + filename;
    releaseLink.href = releases + "/tag/" + tag;
    label.textContent = "Download for Windows";
    meta.textContent = "Windows x64 · v" + version.join(".") + " · " +
      (installer.size / 1048576).toFixed(2) + " MiB";
    value.textContent = checksum;
    button.disabled = !navigator.clipboard;

    if (!navigator.clipboard) {
      feedback.textContent = "Copy is available over HTTPS or localhost.";
      return;
    }
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(checksum);
        feedback.textContent = "SHA-256 checksum copied.";
      } catch {
        feedback.textContent = "Unable to copy the checksum.";
      }
    });
  } catch {
    meta.textContent = "Windows x64 · Release details unavailable";
    value.textContent = "Checksum unavailable.";
    feedback.textContent = "Open GitHub Releases to download the installer and its matching .sha256 file.";
  } finally {
    clearTimeout(timeout);
  }
}

initInstallerChecksum();


/* Windows release history: published releases + curated source notes. */
function parseWindowsNotes(markdown) {
  const notes = new Map();
  let current = null;
  for (const line of markdown.split(/\r?\n/)) {
    if (/^##\s/.test(line)) {
      const match = /^## Windows \[(\d+\.\d+\.\d+)\]\s*$/.exec(line);
      current = match ? match[1] : null;
      if (current) notes.set(current, []);
    } else if (current && /^-\s+/.test(line)) {
      notes.get(current).push(line.replace(/^-\s+/, ""));
    }
  }
  return notes;
}

async function initWindowsChangelog() {
  const list = document.getElementById("windows-changelog-list");
  const status = document.getElementById("windows-changelog-status");
  if (!list || !status) return;
  const repo = "dtkzipp/RPC-Soundcloud";
  const api = "https://api.github.com/repos/" + repo;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  const options = { signal: controller.signal, credentials: "omit" };

  try {
    const notesTask = fetch("https://raw.githubusercontent.com/" + repo + "/main/CHANGELOG.md", options)
      .then((response) => {
        if (!response.ok) throw new Error("Notes unavailable");
        return response.text();
      })
      .then(parseWindowsNotes)
      .catch(() => new Map());
    const releases = [];
    for (let page = 1; page <= 10; page++) {
      const response = await fetch(api + "/releases?per_page=100&page=" + page, options);
      if (!response.ok) throw new Error("Release history unavailable");
      const batch = await response.json();
      if (!Array.isArray(batch)) throw new Error("Invalid release history");
      releases.push(...batch);
      if (batch.length < 100) break;
    }
    const notes = await notesTask;
    const versions = releases
      .filter((release) => !release.draft && !release.prerelease &&
        /^windows-v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(release.tag_name) &&
        Array.isArray(release.assets) &&
        ["RPC-SoundCloud-Setup.exe", "RPC-SoundCloud-Setup.exe.sha256"].every(
          (name) => release.assets.some((asset) => asset.name === name && asset.state === "uploaded")))
      .map((release) => ({ release, version: release.tag_name.slice(9).split(".").map(Number) }))
      .filter(({ version }) => version.every(Number.isSafeInteger))
      .sort((a, b) => b.version[0] - a.version[0] || b.version[1] - a.version[1] || b.version[2] - a.version[2]);

    if (!versions.length) {
      status.textContent = "No published Windows releases found.";
      return;
    }
    const fragment = document.createDocumentFragment();
    versions.forEach(({ release, version }, index) => {
      const number = version.join(".");
      const article = document.createElement("article");
      article.className = "card documentation-card";
      const heading = document.createElement("div");
      heading.className = "documentation-heading";
      const title = document.createElement("h3");
      title.textContent = "Version " + number;
      const label = document.createElement("span");
      label.className = index === 0 ? "release-status available" : "documentation-label";
      label.textContent = index === 0 ? "Latest release" : "Earlier version";
      heading.append(title, label);
      article.append(heading);
      const date = new Date(release.published_at);
      if (release.published_at && !Number.isNaN(date.getTime())) {
        const published = document.createElement("p");
        published.className = "changelog-date";
        published.textContent = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(date);
        article.append(published);
      }
      const items = notes.get(number);
      if (items && items.length) {
        const changes = document.createElement("ul");
        items.forEach((item) => {
          const li = document.createElement("li");
          li.textContent = item;
          changes.append(li);
        });
        article.append(changes);
      } else {
        const message = document.createElement("p");
        message.textContent = "Detailed notes are available on GitHub if provided.";
        article.append(message);
      }
      const link = document.createElement("a");
      link.className = "changelog-release-link";
      link.href = "https://github.com/" + repo + "/releases/tag/" + encodeURIComponent(release.tag_name);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "View release";
      article.append(link);
      fragment.append(article);
    });
    list.replaceChildren(fragment);
    status.hidden = true;
  } catch {
    status.textContent = "Unable to load Windows release history. View all GitHub releases below.";
  } finally {
    clearTimeout(timeout);
  }
}

initWindowsChangelog();


function initChangelogTabs() {
  const tabs = Array.from(document.querySelectorAll(".changelog-switch [role='tab']"));
  if (!tabs.length) return;
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
  if (panels.some((panel) => !panel)) return;

  function activate(index, focus = false) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });
    if (focus) tabs[index].focus({ preventScroll: true });
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activate(index));
    tab.addEventListener("keydown", (event) => {
      let next;
      if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      else return;
      event.preventDefault();
      activate(next, true);
    });
  });
  activate(window.location.hash === "#extension-history" ? 1 : 0);
}

initChangelogTabs();
