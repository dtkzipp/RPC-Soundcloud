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
