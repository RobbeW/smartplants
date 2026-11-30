/*
  Project Smart Plants — launch mark
  Copyright (c) 2026 Robbe Wulgaert

  The inline snippet in each page's <head> adds html.sp-launch-pending when the
  tab is visible and the launch has not been shown in this tab session yet.
  This script mounts the panel, keeps the page inert while it shows, and removes
  it after the hold (or at once on any key, pointer press or drop).
  Data attribute on the <script> tag: data-title.
*/
(function () {
  "use strict";

  var root = document.documentElement;
  if (!root.classList.contains("sp-launch-pending")) return;

  var KEY = "smartplants:launch-seen";
  var HOLD_MS = 1300;
  var LEAVE_MS = 240;
  var script = document.currentScript;
  var data = (script && script.dataset) || {};

  function finishWithoutPanel() {
    root.classList.remove("sp-launch-pending");
  }

  try {
    sessionStorage.setItem(KEY, "1");
  } catch (error) {
    // Storage unavailable: still show once on this page load.
  }

  if (document.visibilityState !== "visible") {
    finishWithoutPanel();
    return;
  }

  var title = data.title || "Smart Plants";

  var MARK =
    '<svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">' +
      // 1. pot (rim and body)
      '<g class="sp-launch__pot">' +
        '<rect x="22" y="52" width="52" height="8" rx="3" fill="#ffffff"/>' +
        '<path d="M27 60h42l-5.2 25.2a3 3 0 0 1-2.9 2.3H35.1a3 3 0 0 1-2.9-2.3Z" fill="#ffffff"/>' +
      "</g>" +
      // 2. soil band inside the pot
      '<g class="sp-launch__soil">' +
        '<rect x="29" y="60" width="38" height="7" rx="2" style="fill: var(--ink, #160033)"/>' +
      "</g>" +
      // 3. capacitive sensor: board with two prongs into the soil
      '<g class="sp-launch__sensor">' +
        '<rect x="57" y="24" width="15" height="13" rx="2.5" fill="#ffffff"/>' +
        '<circle cx="64.5" cy="30.5" r="2.3" style="fill: var(--brand, #5200FF)"/>' +
        '<rect x="59.5" y="36" width="3" height="29" rx="1.5" fill="#ffffff"/>' +
        '<rect x="66.5" y="36" width="3" height="29" rx="1.5" fill="#ffffff"/>' +
      "</g>" +
      // 4. sprout: stem and two leaves
      '<g class="sp-launch__sprout">' +
        '<path d="M40 52V36" stroke="#ffffff" stroke-width="3" stroke-linecap="round" fill="none"/>' +
        '<path d="M40 41c-7.5 0-12.5-4.6-13.5-11.5 7 0 12.4 4 13.5 11.5Z" fill="#ffffff"/>' +
        '<path d="M40 37c6.2-.6 10.8-5 11.8-11.5-6.6.2-11.2 4.6-11.8 11.5Z" fill="#ffffff"/>' +
      "</g>" +
      // 5. accent: mint water drop
      '<g class="sp-launch__drop">' +
        '<path d="M26 10c0 0-6 7.6-6 11.6a6 6 0 0 0 12 0C32 17.6 26 10 26 10Z" style="fill: var(--accent, #3dffd0)"/>' +
      "</g>" +
    "</svg>";

  function mount() {
    var body = document.body;
    if (!body) {
      finishWithoutPanel();
      return;
    }

    var panel = document.createElement("div");
    panel.className = "sp-launch";
    panel.setAttribute("role", "presentation");
    panel.innerHTML =
      '<div class="sp-launch__content">' +
        '<div class="sp-launch__mark">' + MARK + "</div>" +
        '<p class="sp-launch__title"></p>' +
      "</div>";
    panel.querySelector(".sp-launch__title").textContent = title;

    var madeInert = [];
    Array.prototype.forEach.call(body.children, function (child) {
      if (!child.inert && child.tagName !== "SCRIPT") {
        child.inert = true;
        madeInert.push(child);
      }
    });
    body.insertBefore(panel, body.firstChild);

    var done = false;
    var holdTimer = window.setTimeout(function () { close(false); }, HOLD_MS);
    var skipEvents = ["keydown", "pointerdown", "dragenter", "drop"];

    function skip(event) {
      if (event && event.type === "pointerdown") {
        // The press that closes the launch must not also activate what lies beneath it.
        var swallow = function (click) {
          click.preventDefault();
          click.stopPropagation();
        };
        window.addEventListener("click", swallow, { capture: true, once: true });
        window.setTimeout(function () { window.removeEventListener("click", swallow, true); }, 600);
      }
      close(true);
    }
    function onVisibility() {
      if (document.visibilityState !== "visible") close(true);
    }

    function close(immediate) {
      if (done) return;
      done = true;
      window.clearTimeout(holdTimer);
      skipEvents.forEach(function (type) { window.removeEventListener(type, skip, true); });
      document.removeEventListener("visibilitychange", onVisibility);
      madeInert.forEach(function (child) { child.inert = false; });
      root.classList.remove("sp-launch-pending");

      if (immediate) {
        panel.remove();
        return;
      }
      panel.classList.add("is-leaving");
      window.setTimeout(function () { panel.remove(); }, LEAVE_MS);
    }

    skipEvents.forEach(function (type) { window.addEventListener(type, skip, true); });
    document.addEventListener("visibilitychange", onVisibility);
  }

  if (document.body) {
    mount();
  } else {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  }
})();
