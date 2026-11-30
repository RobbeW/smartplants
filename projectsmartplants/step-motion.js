/*
  Project Smart Plants — step motion
  Copyright (c) 2026 Robbe Wulgaert

  Shared by platform.html (script.js) and platform_light.html.
  - indicate(nav): slides the marker behind the active .workflow-step.
  - play(section, label): short loader (three dots + shimmer, about 450 ms,
    aria-busy, announced status), then an 8 px / 260 ms reveal.
    The step itself is already shown and focused: the loader only covers it.
  - Latest wins: a newer step change waits for the running transition;
    intermediate ones are dropped.
  - scrollBehavior(): "auto" under reduced motion, otherwise "smooth".
*/
(function () {
  "use strict";

  var LOADER_MS = 450;
  var REVEAL_MS = 260;
  var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var running = false;
  var waiting = null;
  var statusRegion = null;
  var indicators = [];

  function prefersReducedMotion() {
    return Boolean(reduceQuery && reduceQuery.matches);
  }

  function scrollBehavior() {
    return prefersReducedMotion() ? "auto" : "smooth";
  }

  function ensureStatusRegion() {
    if (statusRegion && document.body.contains(statusRegion)) return statusRegion;
    statusRegion = document.createElement("p");
    statusRegion.className = "sp-visually-hidden";
    statusRegion.setAttribute("role", "status");
    statusRegion.setAttribute("aria-live", "polite");
    document.body.appendChild(statusRegion);
    return statusRegion;
  }

  function ensureLoader(section) {
    var loader = section.querySelector(":scope > .step-loader");
    if (loader) return loader;
    loader = document.createElement("div");
    loader.className = "step-loader";
    loader.hidden = true;
    loader.setAttribute("aria-hidden", "true");
    loader.innerHTML =
      '<p class="step-loader__line">' +
        '<span class="step-loader__dots"><i></i><i></i><i></i></span>' +
        '<span class="step-loader__text"></span>' +
      "</p>" +
      '<div class="step-skeleton step-skeleton--title"></div>' +
      '<div class="step-skeleton"></div>' +
      '<div class="step-skeleton step-skeleton--short"></div>';
    section.insertBefore(loader, section.firstChild);
    return loader;
  }

  function play(section, label) {
    if (!section) return;
    if (running) {
      waiting = { section: section, label: label };
      return;
    }
    running = true;

    var loader = ensureLoader(section);
    loader.querySelector(".step-loader__text").textContent = label;
    ensureStatusRegion().textContent = label;
    section.setAttribute("aria-busy", "true");
    section.classList.remove("is-revealing");
    loader.classList.remove("is-leaving");
    loader.hidden = false;

    window.setTimeout(function () {
      section.removeAttribute("aria-busy");
      loader.classList.add("is-leaving");
      section.classList.add("is-revealing");

      window.setTimeout(function () {
        loader.hidden = true;
        loader.classList.remove("is-leaving");
        section.classList.remove("is-revealing");
        running = false;

        var next = waiting;
        waiting = null;
        if (next && !next.section.hidden) play(next.section, next.label);
      }, REVEAL_MS);
    }, LOADER_MS);
  }

  function getIndicator(nav) {
    var marker = nav.querySelector(":scope > .workflow-indicator");
    if (marker) return marker;
    marker = document.createElement("span");
    marker.className = "workflow-indicator is-measuring";
    marker.setAttribute("aria-hidden", "true");
    nav.insertBefore(marker, nav.firstChild);
    nav.classList.add("has-indicator");
    indicators.push(nav);
    if (window.ResizeObserver) {
      // Re-measure without animating when the nav changes size (resize, fonts, wrapping).
      new ResizeObserver(function () { indicate(nav, { animate: false }); }).observe(nav);
    }
    return marker;
  }

  function place(marker, active) {
    marker.style.width = active.offsetWidth + "px";
    marker.style.height = active.offsetHeight + "px";
    marker.style.transform = "translate(" + active.offsetLeft + "px, " + active.offsetTop + "px)";
  }

  function indicate(nav, options) {
    if (!nav) return;
    var active = nav.querySelector(".workflow-step.is-active");
    var isNew = !nav.querySelector(":scope > .workflow-indicator");
    var marker = getIndicator(nav);
    if (!active) {
      marker.style.opacity = "0";
      return;
    }
    var animate = !isNew && !(options && options.animate === false);

    if (!animate) {
      marker.classList.add("is-measuring");
      place(marker, active);
      marker.style.opacity = "1";
      void marker.offsetWidth;
      marker.classList.remove("is-measuring");
      return;
    }

    if (prefersReducedMotion()) {
      // Same timing, fade instead of slide.
      marker.classList.add("is-measuring");
      marker.style.opacity = "0";
      place(marker, active);
      void marker.offsetWidth;
      marker.classList.remove("is-measuring");
      marker.style.opacity = "1";
      return;
    }

    marker.style.width = active.offsetWidth + "px";
    marker.style.height = active.offsetHeight + "px";
    marker.style.transform = "translate(" + active.offsetLeft + "px, " + active.offsetTop + "px)";
  }

  var resizeFrame = 0;
  window.addEventListener("resize", function () {
    window.cancelAnimationFrame(resizeFrame);
    resizeFrame = window.requestAnimationFrame(function () {
      indicators.forEach(function (nav) { indicate(nav, { animate: false }); });
    });
  });

  window.SmartPlantsStepMotion = {
    play: play,
    indicate: indicate,
    scrollBehavior: scrollBehavior,
    prefersReducedMotion: prefersReducedMotion,
  };
})();
