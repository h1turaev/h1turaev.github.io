/* Landing page behaviour: language, board letters, the hero's cycling menu and the scroll motion.
   Everything is readable without this file; it only adds the motion. */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  /* ---------- language ---------- */
  var LANGS = ['ko', 'en', 'uz'];
  function pickLang() {
    var saved = null;
    try { saved = localStorage.getItem('pf-land'); } catch (e) { /* private mode */ }
    if (LANGS.indexOf(saved) !== -1) return saved;
    var nav = (navigator.language || 'en').toLowerCase();
    if (nav.indexOf('ko') === 0) return 'ko';
    if (nav.indexOf('uz') === 0) return 'uz';
    return 'en';
  }
  function setLang(lang, replay) {
    body.setAttribute('data-l', lang);
    root.setAttribute('lang', lang);
    document.querySelectorAll('.langs button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-set') === lang));
    });
    try {
      localStorage.setItem('pf-land', lang);
      // The engineering page speaks Korean and English only.
      localStorage.setItem('pf-lang', lang === 'ko' ? 'ko' : 'en');
    } catch (e) { /* private mode */ }
    if (replay) placeLetters(document.querySelectorAll('[data-lb]'), true);
    if (hasGsap) window.ScrollTrigger.refresh();
  }

  /* ---------- board letters ---------- */
  // Each letter becomes its own piece, pressed in slightly off true, as on a real letter board.
  function splitNode(node, state) {
    var out = document.createDocumentFragment();
    node.childNodes.forEach(function (child) {
      if (child.nodeType === 3) {
        child.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { out.appendChild(document.createTextNode(' ')); return; }
          var word = document.createElement('span');
          word.className = 'w';
          Array.from(part).forEach(function (letter) {
            var i = state.i++;
            var ch = document.createElement('span');
            ch.className = 'ch';
            ch.textContent = letter;
            ch.style.setProperty('--r', (((i * 37) % 7) - 3) * 0.42 + 'deg');
            ch.style.setProperty('--y', (((i * 53) % 5) - 2) * 0.012 + 'em');
            word.appendChild(ch);
          });
          out.appendChild(word);
        });
      } else if (child.nodeName === 'BR') {
        out.appendChild(child.cloneNode());
      } else {
        out.appendChild(child.cloneNode(true));
      }
    });
    return out;
  }
  function splitAll() {
    document.querySelectorAll('[data-lb]').forEach(function (el) {
      var targets = el.querySelectorAll(':scope > [lang]');
      if (!targets.length) targets = [el];
      targets.forEach(function (t) {
        var label = Array.prototype.map
          .call(t.childNodes, function (n) { return n.nodeName === 'BR' ? ' ' : n.textContent; })
          .join('')
          .replace(/\s+/g, ' ')
          .trim();
        var pieces = splitNode(t, { i: label.length });
        var holder = document.createElement('span');
        holder.setAttribute('aria-hidden', 'true');
        holder.appendChild(pieces);
        var spoken = document.createElement('span');
        spoken.className = 'sr';
        spoken.textContent = label;
        t.textContent = '';
        t.appendChild(spoken);
        t.appendChild(holder);
      });
    });
  }
  function visibleLetters(el) {
    return Array.prototype.filter.call(el.querySelectorAll('.ch'), function (ch) {
      return ch.offsetParent !== null;
    });
  }
  function placeLetters(els, onlyInView) {
    if (!hasGsap || reduce) return;
    Array.prototype.forEach.call(els, function (el) {
      if (onlyInView) {
        var r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
      }
      var letters = visibleLetters(el);
      if (!letters.length) return;
      window.gsap.fromTo(
        letters,
        { yPercent: -70, rotation: function () { return window.gsap.utils.random(-16, 16); }, opacity: 0 },
        {
          yPercent: 0, rotation: 0, opacity: 1, duration: 0.7, ease: 'expo.out',
          stagger: { each: Math.min(0.03, 0.55 / letters.length), from: 'random' },
          clearProps: 'transform,opacity',
        }
      );
    });
  }

  /* ---------- the hero's menu ---------- */
  var rows = Array.prototype.slice.call(document.querySelectorAll('#menu .row'));
  var shots = Array.prototype.slice.call(document.querySelectorAll('#stage .shot'));
  var heroLive = true;
  var held = false;
  var current = -1;
  var timer = null;

  function show(index) {
    current = index;
    rows.forEach(function (row, i) { row.classList.toggle('on', i === index); });
    var id = index >= 0 ? rows[index].getAttribute('data-show') : null;
    shots.forEach(function (shot) { shot.classList.toggle('on', shot.getAttribute('data-shot') === id); });
    if (heroLive) root.setAttribute('data-world', id || 'home');
  }
  function next() {
    if (held || !heroLive || document.hidden) return;
    show((current + 1) % rows.length);
  }
  function startCycle() {
    if (timer || reduce) return;
    timer = window.setInterval(next, 4200);
  }
  rows.forEach(function (row, i) {
    row.addEventListener('pointerenter', function () { held = true; show(i); });
    row.addEventListener('pointerleave', function () { held = false; });
    row.addEventListener('focus', function () { held = true; show(i); });
    row.addEventListener('blur', function () { held = false; });
  });

  /* ---------- start ---------- */
  splitAll();
  setLang(pickLang(), false);
  document.querySelectorAll('.langs button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-set'), true); });
  });

  if (!hasGsap || reduce) {
    // No motion: light the first row and let each section wear its colour as it passes.
    show(0);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var world = entry.target.getAttribute('data-world');
          heroLive = entry.target.classList.contains('hero');
          root.setAttribute('data-world', heroLive ? rows[Math.max(current, 0)].getAttribute('data-show') : world);
        });
      }, { rootMargin: '-45% 0px -45% 0px' });
      document.querySelectorAll('[data-world]').forEach(function (s) { io.observe(s); });
    }
    return;
  }

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  // Opening: the board is lettered by hand, then the first site is hung on it.
  root.setAttribute('data-world', 'home');
  var intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
  var titleLetters = visibleLetters(document.querySelector('.title'));
  intro
    .from(titleLetters, {
      yPercent: -90, rotation: function () { return gsap.utils.random(-22, 22); }, opacity: 0, duration: 0.9,
      stagger: { each: 0.028, from: 'random' }, clearProps: 'transform,opacity',
    })
    .from('.lede, .cta', { y: 22, opacity: 0, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity' }, '-=0.55')
    .from('#menu li', { y: 18, opacity: 0, duration: 0.7, stagger: 0.09, clearProps: 'transform,opacity' }, '-=0.55')
    .add(function () { show(0); startCycle(); }, '-=0.2');

  // Each section re-felts the board in its own colour while it holds the middle of the screen.
  document.querySelectorAll('[data-world]').forEach(function (section) {
    var isHero = section.classList.contains('hero');
    ScrollTrigger.create({
      trigger: section,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: function (self) {
        if (!self.isActive) return;
        heroLive = isHero;
        if (isHero) {
          root.setAttribute('data-world', current >= 0 ? rows[current].getAttribute('data-show') : 'home');
        } else {
          root.setAttribute('data-world', section.getAttribute('data-world'));
        }
      },
    });
  });

  // Headings are pressed into the board as they arrive.
  document.querySelectorAll('.world [data-lb], .plain-world [data-lb]').forEach(function (el) {
    ScrollTrigger.create({
      trigger: el, start: 'top 82%', once: true,
      onEnter: function () { placeLetters([el], false); },
    });
  });

  var mm = gsap.matchMedia();

  // The phone browses its own page as the visitor scrolls past.
  document.querySelectorAll('.phone[data-scrub] img').forEach(function (img) {
    gsap.fromTo(img, { objectPosition: '50% 0%' }, {
      objectPosition: '50% 100%', ease: 'none',
      scrollTrigger: { trigger: img.closest('.pin'), start: 'top 70%', end: 'bottom 10%', scrub: 0.5 },
    });
  });

  mm.add('(min-width: 1000px)', function () {
    document.querySelectorAll('.world').forEach(function (world) {
      var flip = world.classList.contains('flip');
      var pin = world.querySelector('.pin');
      gsap.from(world.querySelector('.show .browser'), {
        xPercent: flip ? -14 : 14, rotation: flip ? -3 : 3, opacity: 0, ease: 'none',
        scrollTrigger: { trigger: pin, start: 'top 95%', end: 'top 35%', scrub: 0.6 },
      });
      gsap.from(world.querySelector('.show .phone'), {
        yPercent: 38, rotation: flip ? -7 : 7, ease: 'none',
        scrollTrigger: { trigger: pin, start: 'top 90%', end: 'top 20%', scrub: 0.6 },
      });
      gsap.from(world.querySelectorAll('.status, .pitch, .points li, .built'), {
        y: 26, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.07,
        scrollTrigger: { trigger: pin, start: 'top 55%', once: true },
      });
      gsap.from(world.querySelectorAll('.rail figure'), {
        y: function (i) { return 60 + i * 26; }, rotation: function (i) { return (i % 2 ? 1 : -1) * 4; }, ease: 'none',
        scrollTrigger: { trigger: world.querySelector('.rail'), start: 'top 100%', end: 'top 45%', scrub: 0.6 },
      });
    });
    gsap.to('#stage', {
      yPercent: -9, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.4 },
    });
  });

  mm.add('(max-width: 999px)', function () {
    document.querySelectorAll('.world .show').forEach(function (showEl) {
      gsap.from(showEl.querySelector('.phone'), {
        yPercent: 22, rotation: 5, ease: 'none',
        scrollTrigger: { trigger: showEl, start: 'top 95%', end: 'top 40%', scrub: 0.5 },
      });
    });
  });

  // Menu rows of the services board arrive one under another.
  gsap.from('.offer li', {
    y: 24, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.08,
    scrollTrigger: { trigger: '.offer', start: 'top 78%', once: true },
  });
  gsap.from('.steps li', {
    y: 24, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.1,
    scrollTrigger: { trigger: '.steps', start: 'top 82%', once: true },
  });
  ['.links', '.reach'].forEach(function (list) {
    gsap.from(list + ' li', {
      y: 18, opacity: 0, duration: 0.6, ease: 'expo.out', stagger: 0.06,
      scrollTrigger: { trigger: list, start: 'top 88%', once: true },
    });
  });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
