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
