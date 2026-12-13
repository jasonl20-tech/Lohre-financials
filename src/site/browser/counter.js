/* Counts a figure up from zero the first time it scrolls into view.
   Without JavaScript, or with reduced motion, the final number from the HTML stays. */
(function () {
  'use strict';

  var counters = document.querySelectorAll('[data-count-to]');
  if (!counters.length) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window) || !window.requestAnimationFrame) return;

  var DURATION = 1600;

  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  function run(el, target) {
    var start = null;
    function frame(now) {
      if (start === null) start = now;
      var t = Math.min((now - start) / DURATION, 1);
      el.textContent = String(Math.round(easeOut(t) * target));
      if (t < 1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      run(entry.target, parseInt(entry.target.getAttribute('data-count-to'), 10));
    });
  }, { threshold: 0.6 });

  Array.prototype.forEach.call(counters, function (el) {
    var target = parseInt(el.getAttribute('data-count-to'), 10);
    if (!isFinite(target) || target <= 0) return;
    el.textContent = '0';
    observer.observe(el);
  });
})();
