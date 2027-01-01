/* Board letters for the engineering pages: section titles are set letter by letter, each pressed
   in slightly off true, and dropped into the grooves when they come into view. Without this file
   the titles are plain text in the same face. */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var count = 0;

  function split(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (child) {
      if (child.nodeType === 1) {
        if (child.nodeName !== 'BR') split(child);
        return;
      }
      if (child.nodeType !== 3 || !child.textContent.trim()) return;
      var out = document.createDocumentFragment();
      child.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { out.appendChild(document.createTextNode(' ')); return; }
        var word = document.createElement('span');
        word.className = 'w';
        Array.from(part).forEach(function (letter) {
          var i = count++;
          var ch = document.createElement('span');
          ch.className = 'ch';
          ch.textContent = letter;
          ch.style.setProperty('--r', (((i * 37) % 7) - 3) * 0.4 + 'deg');
          ch.style.setProperty('--y', (((i * 53) % 5) - 2) * 0.012 + 'em');
          word.appendChild(ch);
        });
        out.appendChild(word);
      });
      node.replaceChild(out, child);
    });
  }

  window.PF_splitLetters = split;

  var titles = Array.prototype.slice.call(document.querySelectorAll('.band h2, .hero h1'));
  titles.forEach(function (title) {
    var label = title.textContent.replace(/\s+/g, ' ').trim();
    var holder = document.createElement('span');
    holder.setAttribute('aria-hidden', 'true');
    while (title.firstChild) holder.appendChild(title.firstChild);
    split(holder);
    title.setAttribute('aria-label', label);
    title.appendChild(holder);
  });

  if (reduce || typeof window.gsap === 'undefined' || !('IntersectionObserver' in window)) return;

  function place(title) {
    var letters = Array.prototype.filter.call(title.querySelectorAll('.ch'), function (ch) {
      return ch.offsetParent !== null;
    });
    if (!letters.length) return;
    window.gsap.fromTo(
      letters,
      { yPercent: -70, rotation: function () { return window.gsap.utils.random(-16, 16); }, opacity: 0 },
      {
        yPercent: 0, rotation: 0, opacity: 1, duration: 0.7, ease: 'expo.out',
        stagger: { each: Math.min(0.025, 0.6 / letters.length), from: 'random' },
        clearProps: 'transform,opacity',
      }
    );
  }

  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      seen.unobserve(entry.target);
      place(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  titles.forEach(function (title) { seen.observe(title); });

  // A language switch re-letters the titles that are on screen.
  document.querySelectorAll('.lang button').forEach(function (button) {
    button.addEventListener('click', function () {
      window.requestAnimationFrame(function () {
        titles.forEach(function (title) {
          var r = title.getBoundingClientRect();
          if (r.bottom > 0 && r.top < window.innerHeight) place(title);
        });
      });
    });
  });
})();
