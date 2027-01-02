/* Landing page behaviour: language, board letters, the hero's cycling menu and the scroll motion.
   Everything is readable without this file; it only adds the motion. */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  /* ---------- language ---------- */
  var LANGS = ['ko', 'en', 'uz', 'ru'];
  function pickLang() {
    var saved = null;
    try { saved = localStorage.getItem('pf-land'); } catch (e) { /* private mode */ }
    if (LANGS.indexOf(saved) !== -1) return saved;
    var nav = (navigator.language || 'en').toLowerCase().slice(0, 2);
    return LANGS.indexOf(nav) !== -1 ? nav : 'en';
  }
  function setLang(lang, replay) {
    body.setAttribute('data-l', lang);
    root.setAttribute('lang', lang);
    document.querySelectorAll('.langs button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-set') === lang));
    });
    try {
      localStorage.setItem('pf-land', lang);
      // The project and engineering pages open in the same language.
      localStorage.setItem('pf-lang', lang);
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

  /* ---------- "Write to me" ---------- */
  // A mailto link does nothing on a device with no mail app set up, so the button opens the ways
  // to reach me instead: copy the address, open Gmail, or use the mail app.
  var writeBox = document.getElementById('write');
  if (writeBox && typeof writeBox.showModal === 'function') {
    document.querySelectorAll('[data-write]').forEach(function (opener) {
      opener.addEventListener('click', function (event) {
        event.preventDefault();
        writeBox.showModal();
      });
    });
    writeBox.addEventListener('click', function (event) {
      if (event.target === writeBox || event.target.closest('.zoom-close')) writeBox.close();
    });
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var field = document.createElement('textarea');
      field.value = text;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      (writeBox && writeBox.open ? writeBox : document.body).appendChild(field);
      field.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      field.remove();
      if (ok) resolve(); else reject(new Error('copy refused'));
    });
  }
  document.querySelectorAll('[data-copy]').forEach(function (button) {
    button.addEventListener('click', function () {
      var text = button.getAttribute('data-copy');
      copyText(text).then(function () {
        button.classList.add('done');
        var status = document.getElementById('copy-status');
        if (status) status.textContent = text;
        window.setTimeout(function () { button.classList.remove('done'); }, 1800);
      }).catch(function () {
        // Copying was refused: select the text so it can be copied by hand.
        var value = button.closest('.write-row').querySelector('.write-value');
        var range = document.createRange();
        range.selectNodeContents(value);
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      });
    });
  });

  /* ---------- services: tap what is needed, and it goes into the message ---------- */
  var picker = document.querySelector('.offer[data-pick]');
  if (picker) {
    var note = document.querySelector('.pick-note');
    var chips = Array.prototype.slice.call(picker.children);
    var HELLO = { en: 'Hello Humoyun, I need: ', ko: '안녕하세요, 다음이 필요합니다: ', uz: 'Salom Humoyun, menga kerak: ', ru: 'Здравствуйте, Хумоюн. Мне нужно: ' };
    var SUBJECT = { en: 'Project', ko: '프로젝트 문의', uz: 'Loyiha', ru: 'Проект' };
    var nameOf = function (chip) {
      var lang = body.getAttribute('data-l') || 'en';
      var el = chip.querySelector('.item [lang="' + lang + '"]') || chip.querySelector('.item [lang="en"]');
      return el.textContent.replace(/\s+/g, ' ').trim();
    };
    var describe = function (chip) {
      if (!note) return;
      note.textContent = '';
      Array.prototype.forEach.call(chip.querySelectorAll('.desc [lang]'), function (part) { note.appendChild(part.cloneNode(true)); });
    };
    var fillMessage = function () {
      var lang = body.getAttribute('data-l') || 'en';
      var picked = chips.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; }).map(nameOf);
      var box = document.querySelector('.write-picked');
      if (box) {
        box.hidden = !picked.length;
        box.querySelector('.write-picked-list').textContent = picked.join(', ');
      }
      var gmail = document.querySelector('#write a[href*="mail.google.com"]');
      var mail = document.querySelector('#write a[href^="mailto:"]');
      [gmail, mail].forEach(function (link) {
        if (!link) return;
        if (!link.hasAttribute('data-base')) link.setAttribute('data-base', link.getAttribute('href'));
        var base = link.getAttribute('data-base');
        if (!picked.length) { link.setAttribute('href', base); return; }
        var subject = encodeURIComponent(SUBJECT[lang] || SUBJECT.en);
        var text = encodeURIComponent((HELLO[lang] || HELLO.en) + picked.join(', ') + '.');
        link.setAttribute('href', link === gmail ? base + '&su=' + subject + '&body=' + text : base + '?subject=' + subject + '&body=' + text);
      });
    };
    picker.classList.add('picking');
    chips.forEach(function (chip) {
      chip.setAttribute('role', 'button');
      chip.setAttribute('tabindex', '0');
      chip.setAttribute('aria-pressed', 'false');
      var press = function () {
        var on = chip.getAttribute('aria-pressed') !== 'true';
        chip.setAttribute('aria-pressed', String(on));
        describe(chip);
        fillMessage();
      };
      chip.addEventListener('click', press);
      chip.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        press();
      });
    });
    if (chips.length) describe(chips[0]);
    document.querySelectorAll('.langs button').forEach(function (b) { b.addEventListener('click', function () { window.setTimeout(fillMessage, 0); }); });
  }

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
    .add(function () { startCycle(); }, '-=0.2')
    // The first site is hung while the title is still being lettered: the right half is never bare.
    .add(function () { show(0); }, 0.35);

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

  // Each screenshot scrolls inside its own frame with the page: see screens.js.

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

  // The portrait is pinned to the board as it comes into view.
  gsap.from('.print', {
    y: 70, rotation: -14, opacity: 0, duration: 1.1, ease: 'expo.out',
    scrollTrigger: { trigger: '.me', start: 'top 72%', once: true }, clearProps: 'transform,opacity',
  });
  gsap.from('.me-say .pitch, .me-say .cta', {
    y: 24, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.08,
    scrollTrigger: { trigger: '.me', start: 'top 62%', once: true },
  });

  // Desktop windows are hung on the board one after another.
  document.querySelectorAll('.desks').forEach(function (grid) {
    gsap.from(grid.querySelectorAll('.desk'), {
      y: 56, opacity: 0, rotation: function (i) { return i % 2 ? 2 : -2; }, duration: 0.9, ease: 'expo.out', stagger: 0.1,
      scrollTrigger: { trigger: grid, start: 'top 78%', once: true },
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
