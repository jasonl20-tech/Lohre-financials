(function () {
  var root = document.querySelector('[data-carousel]');
  if (!root) return;
  var track = root.querySelector('.carousel-track');
  var prev = root.querySelector('[data-carousel-prev]');
  var next = root.querySelector('[data-carousel-next]');
  if (!track || !prev || !next) return;

  function stepSize() {
    var slide = track.querySelector('.slide');
    if (!slide) return 0;
    var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return slide.getBoundingClientRect().width + gap;
  }

  function update() {
    var max = track.scrollWidth - track.clientWidth;
    prev.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= max - 1;
  }

  prev.addEventListener('click', function () {
    track.scrollBy({ left: -stepSize(), behavior: 'auto' });
  });
  next.addEventListener('click', function () {
    track.scrollBy({ left: stepSize(), behavior: 'auto' });
  });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
