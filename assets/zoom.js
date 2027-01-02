/* Opens a screenshot at full size in a dialog: a desktop window (a link marked data-zoom), or a
   phone screen, which opens as a tall page the width of a phone that the reader scrolls through.
   Without this file a window's link simply opens the picture itself. */
(function () {
  'use strict';

  if (typeof HTMLDialogElement === 'undefined') return;
  var dialog = document.getElementById('zoom');
  if (!dialog) {
    // pages that never had the dialog (the engineering pages) get one
    dialog = document.createElement('dialog');
    dialog.id = 'zoom';
    dialog.className = 'zoom';
    dialog.setAttribute('aria-label', 'Screenshot');
    dialog.innerHTML = '<button aria-label="Close" class="zoom-close" type="button"><svg aria-hidden="true" height="22" viewBox="0 0 24 24" width="22"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.4"/></svg></button><img alt=""/>';
    document.body.appendChild(dialog);
  }
  var picture = dialog.querySelector('img');

  var open = function (src, alt, phone) {
    dialog.classList.toggle('zoom-phone', !!phone);
    picture.src = src;
    picture.alt = alt || '';
    dialog.showModal();
    dialog.scrollTop = 0;
    dialog.scrollLeft = 0;
  };

  document.querySelectorAll('a[data-zoom]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      var small = link.querySelector('img');
      open(link.getAttribute('href'), small ? small.alt : '', false);
    });
  });

  // Phone screens: every phone mock-up a visitor can see opens the whole screen.
  var OPEN = { en: 'Open the whole screen', ko: '화면 전체 보기', uz: 'Ekranni to‘liq ochish', ru: 'Открыть экран целиком' };
  var phones = document.querySelectorAll('.rail figure img, .gallery .ph img, .pj-show .pj-phone img, .show .phone img, .ops-phone img');
  Array.prototype.forEach.call(phones, function (img) {
    if (img.closest('a[data-zoom]') || img.closest('[aria-hidden="true"]')) return;
    img.classList.add('zoomable');
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    var label = function () { return (OPEN[document.documentElement.getAttribute('lang')] || OPEN.en) + (img.alt ? ': ' + img.alt : ''); };
    img.setAttribute('aria-label', label());
    var go = function () { img.setAttribute('aria-label', label()); open(img.currentSrc || img.src, img.alt, true); };
    img.addEventListener('click', go);
    img.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); go(); }
    });
  });

  dialog.addEventListener('click', function (event) {
    // A click on the backdrop or on the close button closes it; a click on the picture does not.
    if (event.target === dialog || event.target.closest('.zoom-close')) dialog.close();
  });
})();
