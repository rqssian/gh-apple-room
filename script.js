/* Слайдеры («О нас» и «Отзывы»): стрелки, точки-индикаторы, свайп (через scroll-snap) */
(function () {
  'use strict';

  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function initSlider(slider) {
    var track = slider.querySelector('.slider__track');
    var slides = slider.querySelectorAll('.slider__slide');
    var prevBtn = slider.querySelector('[data-slider-prev]');
    var nextBtn = slider.querySelector('[data-slider-next]');
    var dotsBox = slider.querySelector('[data-slider-dots]');

    var total = slides.length;
    if (!track || !total) return;

    var current = 0;
    var positions = total;
    var step = 1;
    var dots = [];
    var animating = false;
    var timer = null;

    function measure() {
      var slideWidth = slides[0].offsetWidth;
      step = total > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth;
      if (step < 1) step = slideWidth || 1;
      var gap = step - slideWidth;
      var visible = Math.max(1, Math.floor((track.clientWidth + gap + 1) / step));
      var maxPositions = Math.max(1, total - visible + 1);
      var maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      var scrollReachable = Math.max(1, Math.floor(maxScroll / step) + 1);
      positions = Math.max(1, Math.min(maxPositions, scrollReachable));
      if (current >= positions) current = positions - 1;
    }

    function setActive(index) {
      current = index;
      for (var j = 0; j < dots.length; j++) {
        dots[j].setAttribute('aria-current', j === index ? 'true' : 'false');
      }
    }

    function makeDot(index) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'slider__dot';
      dot.setAttribute('aria-label', 'Положение ' + (index + 1) + ' из ' + positions);
      dot.addEventListener('click', function () {
        goTo(index);
      });
      dotsBox.appendChild(dot);
      dots.push(dot);
    }

    function buildDots() {
      if (!dotsBox) return;
      dotsBox.innerHTML = '';
      dots = [];
      for (var i = 0; i < positions; i++) makeDot(i);
      setActive(Math.min(current, positions - 1));
    }

    function goTo(index, instant) {
      index = (index + positions) % positions;
      animating = !instant;
      setActive(index);
      track.scrollTo({
        left: slides[index].offsetLeft - slides[0].offsetLeft,
        behavior: instant || prefersReducedMotion() ? 'auto' : 'smooth'
      });
    }

    function syncFromScroll() {
      var index = Math.round(track.scrollLeft / step);
      index = Math.max(0, Math.min(positions - 1, index));
      if (index !== current) setActive(index);
    }

    track.addEventListener('scroll', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        animating = false;
        syncFromScroll();
      }, 120);

      if (!animating) syncFromScroll();
    }, { passive: true });

    if (prevBtn) prevBtn.addEventListener('click', function () { goTo(current - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goTo(current + 1); });

    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goTo(current - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goTo(current + 1);
      }
    });

    window.addEventListener('resize', function () {
      var before = positions;
      measure();
      if (positions !== before) buildDots();
      goTo(Math.min(current, positions - 1), true);
    });

    measure();
    buildDots();
    window.addEventListener('load', function () {
      var before = positions;
      measure();
      if (positions !== before) buildDots();
    });
  }

  var sliders = document.querySelectorAll('[data-slider]');
  for (var s = 0; s < sliders.length; s++) initSlider(sliders[s]);
})();

/* Подсветка выбранного раздела */
(function () {
  'use strict';

  var navLinks = document.querySelectorAll('.header__nav a[href^="#"], .footer__nav a[href^="#"]');
  if (!navLinks.length) return;

  var header = document.querySelector('.header');
  var HIGHLIGHT_MS = 1500;

  function flash(el, className) {
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
    var key = '_flash_' + className;
    clearTimeout(el[key]);
    el[key] = setTimeout(function () {
      el.classList.remove(className);
    }, HIGHLIGHT_MS);
  }

  function highlight(targets, withHeader) {
    document.querySelectorAll('.section--highlight').forEach(function (el) {
      el.classList.remove('section--highlight');
    });

    targets.forEach(function (el) {
      if (el) flash(el, 'section--highlight');
    });

    if (!header) return;
    if (withHeader) {
      flash(header, 'header--highlight');
    } else {
      header.classList.remove('header--highlight');
    }
  }

  navLinks.forEach(function (link) {
    link.addEventListener('click', function (e) {
      var href = link.getAttribute('href');
      if (!href || href.length < 2) return;

      if (href === '#about') {
        e.preventDefault();
        var hero = document.querySelector('.hero');
        var about = document.getElementById('about');
        var targets = [hero, about];

        if (hero) {
          targets = targets.concat(Array.prototype.slice.call(hero.querySelectorAll('.card, .hero__minis > *')));
        }
        if (about) {
          targets = targets.concat(Array.prototype.slice.call(about.querySelectorAll('.card, .slider, .fact')));
        }

        document.documentElement.style.scrollBehavior = 'auto';
        window.scrollTo(0, 0);
        document.documentElement.style.scrollBehavior = '';

        highlight(targets, false);
        return;
      }

      var target = document.getElementById(href.slice(1));
      if (!target) return;
      highlight([target], true);
    });
  });
})();

/* Прелоадер: сокращён до 600 мс */
(function () {
  'use strict';

  var preloader = document.getElementById('preloader');
  if (!preloader) return;

  var hidden = false;
  function hidePreloader() {
    if (hidden) return;
    hidden = true;
    preloader.classList.add('is-done');
    window.setTimeout(function () {
      if (preloader && preloader.parentNode) {
        preloader.parentNode.removeChild(preloader);
      }
    }, 750);
  }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var minDelay = reduce ? 250 : 600;
  var startTime = Date.now();

  function scheduleHide() {
    var elapsed = Date.now() - startTime;
    var remaining = Math.max(0, minDelay - elapsed);
    window.setTimeout(hidePreloader, remaining);
  }

  if (document.readyState === 'complete') {
    scheduleHide();
  } else {
    window.addEventListener('load', scheduleHide, { once: true });
    window.setTimeout(hidePreloader, 3500);
  }
})();

/* Телефоны: тап на сенсорных экранах */
(function () {
  'use strict';

  var hits = document.querySelectorAll('.side .hit');
  if (!hits.length) return;

  var timers = new WeakMap();

  hits.forEach(function (hit) {
    hit.addEventListener('click', function () {
      var side = hit.closest('.side');
      if (!side) return;

      clearTimeout(timers.get(side));
      side.classList.toggle('is-active');

      if (side.classList.contains('is-active')) {
        timers.set(side, setTimeout(function () {
          side.classList.remove('is-active');
        }, 3500));
      }
    });
  });
})();
