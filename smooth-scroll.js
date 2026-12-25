/* ============================================================================
   Smooth scrolling — Lenis v1.3.30 (https://github.com/darkroomengineering/lenis)
   MIT © darkroom.engineering. Vendored locally (lenis.min.js / lenis-snap.min.js)
   so the site's core scrolling never depends on a CDN being reachable.

   Lenis wraps the browser's *native* scroll rather than transforming a
   container, so window.scrollY, getBoundingClientRect and IntersectionObserver
   stay accurate — every scroll-driven effect on this site keeps working
   unchanged (chapter choreography, neural background, parallax, nav, reveals).

   Deliberately NOT enabled for:
   - touch devices: momentum scrolling is already smooth at OS level there, and
     native CSS scroll-snap works. Lenis would replace both for no gain.
   - prefers-reduced-motion / ?static=1: plain native scrolling instead.

   While Lenis runs it puts .lenis on <html>, which switches off this site's
   CSS scroll-snap fallback. Lenis cannot coexist with CSS scroll-snap, so
   chapter snapping is handed to lenis/snap below.
   ========================================================================= */
(function () {
  "use strict";

  if (!window.Lenis) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    /[?&]static=1/.test(location.search);
  if (reduced || !window.matchMedia("(pointer: fine)").matches) return;

  var lenis = new window.Lenis({
    autoRaf: true,          // constructed before the page's own rAF loops, so
                            // scroll is updated before anything reads scrollY
    lerp: 0.09,             // slightly heavier than default for a cinematic glide
    smoothWheel: true,
    syncTouch: false,
    stopInertiaOnNavigate: true
  });

  window.__lenis = lenis;

  /* Same-page anchors (chapter nav, story CTAs, footer links).
     Lenis's own `anchors` option starts a smooth scroll but never calls
     preventDefault, so the browser's instant hash jump wins the race and the
     glide is never seen. Handle them here instead, preserving the history
     behaviour the native jump had: a new entry, and Back returning to the
     previous chapter. */
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var hash = a.getAttribute("href");
    if (!hash || hash === "#") return;
    var target;
    try { target = document.querySelector(hash); } catch (err) { return; }
    if (!target) return;
    e.preventDefault();
    lenis.scrollTo(target, { force: true });
    if (location.hash !== hash) history.pushState(null, "", hash);
  });

  // keep Back/Forward working now that we own the hash
  window.addEventListener("popstate", function () {
    var target = null;
    if (location.hash) { try { target = document.querySelector(location.hash); } catch (err) { target = null; } }
    lenis.scrollTo(target || 0, { force: true });
  });

  /* Chapter snapping (index page).

     Proximity rather than mandatory: several chapters are taller than the
     viewport, and mandatory snapping drags the reader back to the chapter
     start before they can reach the bottom of it.

     Chapters taller than the viewport get a second snap point aligned to
     their END, so their lower half is a comfortable resting place too. Without
     it, proximity leaves a dead zone mid-chapter where the scroll settles
     halfway between two chapters and frames neither. */
  var chapters = Array.prototype.slice.call(document.querySelectorAll(".chapter"));
  if (chapters.length > 1 && window.Snap) {
    var snap = new window.Snap(lenis, {
      type: "proximity",
      distanceThreshold: "50%",
      debounce: 320,
      duration: 0.9
    });
    chapters.forEach(function (chapter) {
      var tallerThanViewport = chapter.offsetHeight > window.innerHeight + 4;
      snap.addElement(chapter, { align: tallerThanViewport ? ["start", "end"] : "start" });
    });
    window.__lenisSnap = snap;
  }
})();
