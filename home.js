/* Главная: стрелки карусели отзывов и плавающая кнопка записи на телефоне. Без библиотек. */
(function () {
  var track = document.querySelector('[data-carousel]');
  var prev = document.querySelector('[data-prev]');
  var next = document.querySelector('[data-next]');
  if (track && prev && next) {
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var step = function () {
      var card = track.querySelector('li');
      if (!card) return track.clientWidth;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card.getBoundingClientRect().width + gap;
    };
    var update = function () {
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    };
    var go = function (dir) {
      track.scrollBy({ left: dir * step(), behavior: calm ? 'auto' : 'smooth' });
    };
    prev.hidden = false;
    next.hidden = false;
    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  var bar = document.querySelector('[data-sticky]');
  var heroBtn = document.querySelector('[data-hero-cta]');
  var finalBtn = document.querySelector('[data-final-cta]');
  if (bar && heroBtn && 'IntersectionObserver' in window) {
    var seen = { hero: true, fin: false };
    var paint = function () { bar.classList.toggle('on', !seen.hero && !seen.fin); };
    new IntersectionObserver(function (e) { seen.hero = e[0].isIntersecting; paint(); }).observe(heroBtn);
    if (finalBtn) new IntersectionObserver(function (e) { seen.fin = e[0].isIntersecting; paint(); }).observe(finalBtn);
  }
})();
