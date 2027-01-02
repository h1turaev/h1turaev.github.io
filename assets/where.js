/* "Where am I": on the long engineering pages a bar under the header always names the section
   and the part of it being read, counts the parts, shows how far through the section the reader
   is, and opens the page's outline. The header's own links light up to match. */
(function () {
  'use strict';

  var main = document.querySelector('main');
  var header = document.querySelector('.top');
  if (!main || !header || !('IntersectionObserver' in window)) return;
  var nav = header.querySelector('.nav');
  var root = document.documentElement;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  var WORDS = {
    en: { here: 'You are here', outline: 'On this page', parts: 'parts', open: 'Open the outline of this page', back: 'Back', backTo: 'Back to where I was', top: 'Top of the page' },
    ko: { here: '현재 위치', outline: '이 페이지의 목차', parts: '개 항목', open: '이 페이지의 목차 열기', back: '돌아가기', backTo: '보던 곳으로 돌아가기', top: '페이지 맨 위' },
    uz: { here: 'Hozir shu yerdasiz', outline: 'Shu sahifada', parts: 'ta qism', open: 'Sahifa mundarijasini ochish', back: 'Qaytish', backTo: 'O‘qib turgan joyga qaytish', top: 'Sahifa boshi' },
    ru: { here: 'Вы здесь', outline: 'На этой странице', parts: 'частей', open: 'Открыть оглавление страницы', back: 'Назад', backTo: 'Вернуться туда, где читали', top: 'Начало страницы' }
  };
  var words = function () { return WORDS[root.getAttribute('lang')] || WORDS.en; };

  // The heading a reader sees now: each language has its own element, and one is shown.
  var shown = function (list) {
    for (var i = 0; i < list.length; i++) if (list[i].getClientRects().length) return list[i].textContent.replace(/\s+/g, ' ').trim();
    return list.length ? list[0].textContent.replace(/\s+/g, ' ').trim() : '';
  };
  // "Seeann Solution: the medical ordering platform…" is "Seeann Solution" in the bar.
  var brief = function (text) { var at = text.indexOf(': '); return at > 3 ? text.slice(0, at) : text; };

  var sections = Array.prototype.filter.call(main.children, function (el) {
    return el.tagName === 'SECTION' && el.id && !el.classList.contains('hero');
  }).map(function (el) {
    return {
      el: el,
      title: function () { return shown(el.querySelectorAll('.band h2, :scope > .wrap > h2')); },
      parts: Array.prototype.map.call(el.querySelectorAll('.case[id]'), function (part) {
        return { el: part, title: function () { return shown(part.querySelectorAll('.txt > h3')); } };
      })
    };
  });
  if (!sections.length) return;

  // ---- the bar ----
  var box = document.createElement('div');
  box.className = 'where';
  box.hidden = true;
  box.innerHTML =
    '<button type="button" class="where-back" hidden><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6"/></svg><span></span><em></em></button>' +
    '<button type="button" class="where-bar" aria-expanded="false" aria-controls="where-list">' +
      '<span class="where-dot" aria-hidden="true"></span>' +
      '<span class="where-sec"></span><span class="where-sep" aria-hidden="true">/</span><span class="where-part"></span>' +
      '<span class="where-count"></span>' +
      '<svg class="where-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' +
    '</button>' +
    '<span class="where-line" aria-hidden="true"><i></i></span>' +
    '<nav class="where-list" id="where-list" hidden></nav>';
  header.parentNode.insertBefore(box, header.nextSibling);
  var bar = box.querySelector('.where-bar');
  var secText = box.querySelector('.where-sec');
  var sep = box.querySelector('.where-sep');
  var partText = box.querySelector('.where-part');
  var count = box.querySelector('.where-count');
  var line = box.querySelector('.where-line i');
  var list = box.querySelector('.where-list');
  var back = box.querySelector('.where-back');

  var now = { sec: -1, part: -1 };

  var paint = function () {
    var w = words();
    var sec = sections[now.sec];
    if (!sec) return;
    var part = sec.parts[now.part];
    secText.textContent = brief(sec.title());
    partText.textContent = part ? brief(part.title()) : '';
    sep.hidden = !part;
    count.textContent = sec.parts.length ? (part ? (now.part + 1) + ' / ' + sec.parts.length : sec.parts.length + ' ' + w.parts) : '';
    count.hidden = !sec.parts.length;
    bar.setAttribute('aria-label', w.here + ': ' + brief(sec.title()) + (part ? ', ' + brief(part.title()) : '') + '. ' + w.open);
    list.setAttribute('aria-label', w.outline);
    if (!list.hidden) outline();
  };

  // ---- the way back: every jump remembers the place the reader left ----
  var trail = [];
  var place = function () {
    var sec = sections[now.sec];
    if (!sec) return words().top;
    var part = sec.parts[now.part];
    return brief(sec.title()) + (part ? ' / ' + brief(part.title()) : '');
  };
  var showBack = function () {
    var last = trail[trail.length - 1];
    back.hidden = !last;
    if (!last) return;
    var w = words();
    back.querySelector('span').textContent = w.back;
    back.querySelector('em').textContent = last.name;
    back.setAttribute('aria-label', w.backTo + ': ' + last.name);
  };
  var remember = function () {
    var last = trail[trail.length - 1];
    if (last && Math.abs(last.y - window.scrollY) < 200) return;
    // what stands in the middle of the screen, and where: the way back puts exactly that there again
    var seen = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
    if (seen && seen.closest('.top, .where, dialog')) seen = null;
    var entry = { y: window.scrollY, name: place(), away: false, seen: seen, top: seen ? seen.getBoundingClientRect().top : 0 };
    trail.push(entry);
    if (trail.length > 8) trail.shift();
    showBack();
    // a "jump" that went nowhere far needs no way back
    window.setTimeout(function () {
      if (entry.away) return;
      var at = trail.indexOf(entry);
      if (at >= 0 && Math.abs(window.scrollY - entry.y) < window.innerHeight * 0.8) { trail.splice(at, 1); showBack(); tick(); }
    }, 2500);
  };
  var go = function (target) {
    var far = Math.abs(target.getBoundingClientRect().top) > window.innerHeight * 1.5;
    target.scrollIntoView({ behavior: calm.matches || far ? 'instant' : 'smooth', block: 'start' });
  };
  back.addEventListener('click', function () {
    var last = trail.pop();
    showBack();
    if (!last) return;
    if (last.href) { try { sessionStorage.setItem('pf-restore', JSON.stringify({ href: last.href, y: last.y, at: last.at })); sessionStorage.removeItem('pf-return'); } catch (e) { /* private mode */ } location.href = last.href; return; }
    window.scrollTo({ top: last.y, behavior: 'instant' });
    // the header is taller where the bar is away (on phones): once it has settled, the difference is taken out
    var settle = function (left) {
      if (!last.seen || !last.seen.isConnected) return;
      var off = last.seen.getBoundingClientRect().top - last.top;
      if (Math.abs(off) > 1 && Math.abs(off) < 200) window.scrollBy({ top: off, behavior: 'instant' });
      if (left) window.requestAnimationFrame(function () { settle(left - 1); });
    };
    window.requestAnimationFrame(function () { settle(8); });
  });
  // any other link that jumps within the page (the header's links, the index, "Top") is remembered too
  document.addEventListener('click', function (event) {
    var a = event.target.closest ? event.target.closest('a[href]') : null;
    if (!a || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
    var href = a.getAttribute('href');
    if (href.charAt(0) === '#' && href.length > 1 && document.getElementById(href.slice(1))) { remember(); return; }
    // a link to the other long page: it will offer the way back to this exact place
    if (/^(details|engineering)\.html/.test(href)) {
      try { sessionStorage.setItem('pf-return', JSON.stringify({ href: (location.pathname.split('/').pop() || 'engineering').replace(/\.html$/, '') + '.html', y: window.scrollY, at: anchor(), name: place() })); } catch (e) { /* private mode */ }
    }
  });
  // where the reader is, as "this far into this part": it survives pictures loading and a change of language
  var anchor = function () {
    var sec = sections[now.sec];
    if (!sec) return null;
    var el = (sec.parts[now.part] || sec).el;
    return { id: el.id, dy: Math.round(-el.getBoundingClientRect().top) };
  };
  var land = function (at, y) {
    var el = at && document.getElementById(at.id);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + at.dy, behavior: 'instant' });
    else window.scrollTo({ top: y, behavior: 'instant' });
  };
  window.PF_where = { remember: remember, place: place };

  // ---- the outline: every section; the one being read shows its parts ----
  var jump = function (target) {
    return function (event) {
      event.preventDefault();
      close();
      remember();
      go(target);
      if (history.replaceState) history.replaceState(null, '', '#' + target.id);
    };
  };
  var outline = function () {
    var ol = document.createElement('ol');
    sections.forEach(function (sec, i) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + sec.el.id;
      a.innerHTML = '<span class="where-n"></span><span class="where-t"></span><span class="where-k"></span>';
      a.querySelector('.where-n').textContent = String(i + 1).padStart(2, '0');
      a.querySelector('.where-t').textContent = sec.title();
      a.querySelector('.where-k').textContent = sec.parts.length ? String(sec.parts.length) : '';
      if (i === now.sec) a.setAttribute('aria-current', now.part < 0 ? 'true' : 'step');
      a.addEventListener('click', jump(sec.el));
      li.appendChild(a);
      if (i === now.sec && sec.parts.length) {
        var inner = document.createElement('ol');
        sec.parts.forEach(function (part, n) {
          var row = document.createElement('li');
          var link = document.createElement('a');
          link.href = '#' + part.el.id;
          link.textContent = part.title();
          if (n === now.part) link.setAttribute('aria-current', 'true');
          link.addEventListener('click', jump(part.el));
          row.appendChild(link);
          inner.appendChild(row);
        });
        li.appendChild(inner);
      }
      ol.appendChild(li);
    });
    list.textContent = '';
    var head = document.createElement('p');
    head.className = 'where-h';
    head.textContent = words().outline;
    list.appendChild(head);
    list.appendChild(ol);
  };
  var open = function () {
    outline();
    list.hidden = false;
    bar.setAttribute('aria-expanded', 'true');
    var current = list.querySelector('[aria-current="true"]') || list.querySelector('[aria-current]');
    if (current) current.scrollIntoView({ block: 'center' });
  };
  var close = function () {
    if (list.hidden) return;
    list.hidden = true;
    bar.setAttribute('aria-expanded', 'false');
  };
  bar.addEventListener('click', function () { if (list.hidden) open(); else close(); });
  document.addEventListener('click', function (event) { if (!box.contains(event.target)) close(); });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && !list.hidden) { close(); bar.focus(); } });

  // ---- the header's own links ----
  var links = nav ? Array.prototype.filter.call(nav.querySelectorAll('a[href^="#"]'), function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }) : [];
  var lit = null;
  var light = function () {
    if (!links.length) return;
    var sec = sections[now.sec];
    var pick = null;
    if (sec) {
      var part = sec.parts[now.part];
      var want = part ? '#' + part.el.id : null;
      links.forEach(function (a) { if (want && a.getAttribute('href') === want) pick = a; });
      if (!pick) {
        // the section's own link, or the link of the nearest section before it that has one
        for (var i = now.sec; i >= 0 && !pick; i--) {
          var id = '#' + sections[i].el.id;
          links.forEach(function (a) { if (a.getAttribute('href') === id) pick = a; });
        }
      }
    }
    if (pick === lit) return;
    if (lit) lit.removeAttribute('aria-current');
    lit = pick;
    if (pick) {
      pick.setAttribute('aria-current', 'true');
      // a row of links that slides sideways keeps the lit one in view
      if (nav.scrollWidth > nav.clientWidth + 2) nav.scrollTo({ left: pick.offsetLeft - (nav.clientWidth - pick.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
    }
  };

  // ---- reading position ----
  var measure = function () {
    var top = header.getBoundingClientRect().bottom;
    box.style.setProperty('--where-top', Math.round(top) + 'px');
    var mark = top + (box.hidden ? 0 : bar.offsetHeight) + 18;
    root.style.scrollPaddingTop = Math.round(top + 52) + 'px';
    var s = -1;
    for (var i = 0; i < sections.length; i++) if (sections[i].el.getBoundingClientRect().top <= mark) s = i;
    var p = -1;
    var progress = 0;
    if (s >= 0) {
      var sec = sections[s];
      for (var n = 0; n < sec.parts.length; n++) if (sec.parts[n].el.getBoundingClientRect().top <= mark) p = n;
      var r = sec.el.getBoundingClientRect();
      progress = Math.max(0, Math.min(1, (mark - r.top) / Math.max(1, r.height - (window.innerHeight - mark))));
    }
    line.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
    // the reader found the way back alone: the remembered place is dropped
    var last = trail[trail.length - 1];
    if (last && !last.href) {
      var apart = Math.abs(window.scrollY - last.y);
      if (!last.away) { if (apart > window.innerHeight * 0.8) last.away = true; }
      else if (apart < window.innerHeight * 0.4) { trail.pop(); showBack(); }
    }
    var was = box.hidden;
    box.hidden = s < 0 && !trail.length;
    bar.hidden = s < 0;
    root.classList.toggle('where-on', !box.hidden);
    if (s < 0) close();
    // the header changes height on a phone when the bar takes the place of its links
    box.style.setProperty('--where-top', Math.round(header.getBoundingClientRect().bottom) + 'px');
    if (s !== now.sec || p !== now.part || was !== box.hidden) {
      now.sec = s; now.part = p;
      paint();
      light();
    }
  };
  var queued = false;
  var tick = function () {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(function () { queued = false; measure(); });
  };
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', tick);
  window.addEventListener('load', tick);
  // a change of language changes every title; the translations arrive a moment later
  new MutationObserver(function () { paint(); window.setTimeout(paint, 400); window.setTimeout(paint, 1500); })
    .observe(root, { attributes: true, attributeFilter: ['lang'] });
  // arriving from the other long page: offer the way back to the place that was being read there,
  // or, on the way back, land on that exact place
  try {
    var restore = JSON.parse(sessionStorage.getItem('pf-restore') || 'null');
    var here = (location.pathname.split('/').pop() || 'engineering').replace(/\.html$/, '') + '.html';
    if (restore && restore.href === here) {
      sessionStorage.removeItem('pf-restore');
      // once when the page has loaded, and again when the translations and late pictures have settled,
      // unless the reader has started scrolling meanwhile
      var touched = false;
      var stop = function () { touched = true; };
      window.addEventListener('wheel', stop, { passive: true, once: true });
      window.addEventListener('touchmove', stop, { passive: true, once: true });
      window.addEventListener('keydown', stop, { once: true });
      var put = function () { if (!touched) land(restore.at, restore.y); };
      window.addEventListener('load', function () { put(); window.setTimeout(put, 500); window.setTimeout(put, 1400); });
    }
    var from = JSON.parse(sessionStorage.getItem('pf-return') || 'null');
    if (from && from.href && from.href !== here) { trail.push({ href: from.href, y: from.y, at: from.at, name: from.name }); showBack(); }
  } catch (e) { /* private mode */ }
  new MutationObserver(showBack).observe(root, { attributes: true, attributeFilter: ['lang'] });
  measure();
})();
