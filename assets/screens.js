/* Screens that browse themselves: as the page scrolls, each screenshot scrolls inside its own
   frame, phone and desktop alike, in step with the visitor's scroll. The pictures are taller than
   their frames; without this file each frame simply shows the top of its page. */
(function () {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var pictures = Array.prototype.slice.call(
    document.querySelectorAll('.show .browser img, .show .phone img, .desk .browser img, .rail img, .pc img, .ph img, .pj-show img, .ops-phone img')
  );
  if (!pictures.length) return;

  var SPEED = 1;
  var onScreen = new Set();
  var queued = false;

  function place() {
    queued = false;
    var vh = window.innerHeight;
    onScreen.forEach(function (img) {
      if (!img.naturalWidth) return;
      // the project page's opening screen on a phone is moved by its own script
      if (img.closest('.m-open')) return;
      var box = img.getBoundingClientRect();
      // How far the picture can travel inside its frame, in screen pixels.
      var travel = (img.naturalHeight / img.naturalWidth) * box.width - box.height;
      if (travel <= 1) return;
      // One pixel of page scroll moves the picture one pixel, from the moment the frame's top
      // passes the lower part of the screen.
      // A frame already on screen when the page opens starts from the top of its picture.
      var line = Math.min(vh * 0.78, box.top + window.scrollY);
      var moved = (line - box.top) * SPEED;
      var progress = Math.max(0, Math.min(1, moved / travel));
      img.style.objectPosition = '50% ' + (progress * 100).toFixed(2) + '%';
    });
  }
  function ask() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(place);
  }

  if ('IntersectionObserver' in window) {
    var watch = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) onScreen.add(entry.target);
        else onScreen.delete(entry.target);
      });
      ask();
    }, { rootMargin: '12% 0px' });
    pictures.forEach(function (img) {
      watch.observe(img);
      if (!img.complete) img.addEventListener('load', ask, { once: true });
    });
  } else {
    pictures.forEach(function (img) { onScreen.add(img); });
  }

  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask);
  ask();
})();
