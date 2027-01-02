/* What a phone gets on every page: one language button with a sheet, a tab bar that knows where
   the reader is, and technical cases that open one at a time. Each part is skipped where the page
   has nothing for it. */
(function () {
  'use strict';

  var phone = window.matchMedia('(max-width: 719px)');
  var root = document.documentElement;
  root.classList.add('m-js');

  /* ---------- language: one button, a sheet from the bottom ---------- */
  var group = document.querySelector('.lang, .langs');
  var NAMES = { ko: '한국어', en: 'English', uz: 'O‘zbekcha', ru: 'Русский' };
  if (group && typeof HTMLDialogElement !== 'undefined') {
    var CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    var CHECK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    var pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'lang-pill';
    pill.setAttribute('aria-haspopup', 'dialog');
    group.parentNode.insertBefore(pill, group.nextSibling);

    var sheet = document.createElement('dialog');
    sheet.className = 'm-sheet';
    sheet.setAttribute('aria-label', 'Language');
    var html = '<span class="m-grab" aria-hidden="true"></span>';
    Array.prototype.forEach.call(group.querySelectorAll('button[data-set]'), function (b) {
      var code = b.getAttribute('data-set');
      html += '<button type="button" class="m-opt" data-lang="' + code + '"><span>' + (NAMES[code] || code) +
        '</span><span style="display:flex;align-items:center;gap:10px"><small>' + code.toUpperCase() + '</small>' + CHECK + '</span></button>';
    });
    sheet.innerHTML = html;
    document.body.appendChild(sheet);

    var currentLang = function () {
      var on = group.querySelector('button[aria-pressed="true"]');
      return on ? on.getAttribute('data-set') : 'en';
    };
    var paint = function () {
      var code = currentLang();
      pill.innerHTML = '<span>' + code.toUpperCase() + '</span>' + CHEVRON;
      pill.setAttribute('aria-label', 'Language: ' + (NAMES[code] || code));
      Array.prototype.forEach.call(sheet.querySelectorAll('.m-opt'), function (o) {
        o.setAttribute('aria-pressed', String(o.getAttribute('data-lang') === code));
      });
    };
    paint();
    new MutationObserver(paint).observe(group, { attributes: true, subtree: true, attributeFilter: ['aria-pressed'] });
    pill.addEventListener('click', function () { sheet.showModal(); });
    sheet.addEventListener('click', function (event) {
      var option = event.target.closest('.m-opt');
      if (option) {
        var target = group.querySelector('button[data-set="' + option.getAttribute('data-lang') + '"]');
        if (target) target.click();
        sheet.close();
      } else if (event.target === sheet) {
        sheet.close();
      }
    });
  }

  /* ---------- tab bar: the tab of the part on screen is lit ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tabbar a[data-spy]'));
  if (tabs.length) {
    var marks = tabs.map(function (tab) { return document.querySelector(tab.getAttribute('data-spy')); });
    var lit = -1;
    var spy = function () {
      if (!phone.matches) return;
      var line = window.innerHeight * 0.42;
      var best = 0;
      var bestTop = -Infinity;
      marks.forEach(function (mark, i) {
        if (!mark) return;
        var top = mark.getBoundingClientRect().top;
        if (top <= line && top > bestTop) { bestTop = top; best = i; }
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) best = marks.length - 1;
      if (best === lit) return;
      lit = best;
      tabs.forEach(function (tab, i) { tab.setAttribute('aria-current', String(i === best)); });
    };
    var queued = false;
    window.addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(function () { queued = false; spy(); });
    }, { passive: true });
    window.addEventListener('resize', spy);
    window.addEventListener('load', spy);
    spy();
  }

  /* ---------- technical cases: a list that opens, one tap each ---------- */
  var cases = Array.prototype.slice.call(document.querySelectorAll('.pj .case'));
  if (cases.length) {
    var arrange = function () {
      cases.forEach(function (box) {
        box.classList.toggle('m-acc', phone.matches);
        Array.prototype.forEach.call(box.querySelectorAll('.txt > h3'), function (title) {
          if (phone.matches) {
            title.setAttribute('role', 'button');
            title.setAttribute('tabindex', '0');
            title.setAttribute('aria-expanded', String(box.classList.contains('open')));
          } else {
            title.removeAttribute('role');
            title.removeAttribute('tabindex');
            title.removeAttribute('aria-expanded');
          }
        });
      });
    };
    var toggle = function (box, open) {
      box.classList.toggle('open', open === undefined ? !box.classList.contains('open') : open);
      arrange();
    };
    document.addEventListener('click', function (event) {
      if (!phone.matches) return;
      var title = event.target.closest('.m-acc .txt > h3');
      if (title) toggle(title.closest('.case'));
    });
    document.addEventListener('keydown', function (event) {
      if (!phone.matches || (event.key !== 'Enter' && event.key !== ' ')) return;
      var title = event.target.closest && event.target.closest('.m-acc .txt > h3');
      if (!title) return;
      event.preventDefault();
      toggle(title.closest('.case'));
    });
    var openTarget = function () {
      var id = (location.hash || '').slice(1);
      var box = id && document.getElementById(id);
      if (box && box.classList.contains('case')) toggle(box, true);
    };
    if (phone.addEventListener) phone.addEventListener('change', arrange); else phone.addListener(arrange);
    window.addEventListener('hashchange', openTarget);
    // Uzbek and Russian titles are added after the page loads: give them the same role.
    new MutationObserver(function (list) {
      if (list.some(function (m) { return m.addedNodes.length; })) arrange();
    }).observe(document.querySelector('.pj'), { childList: true, subtree: true });
    arrange();
    openTarget();
  }
})();

/* "About me" on a phone: the first lines are shown, the rest opens and folds away again, so whoever
   came for the work is two swipes from it. */
(function () {
  'use strict';
  var more = document.getElementById('me-more');
  var button = document.querySelector('.me-toggle');
  if (!more || !button) return;
  var phone = window.matchMedia('(max-width: 719px)');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var measure = function () {
    // the page is a different height now: what appears on scroll has to know
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  };
  var set = function (open) {
    button.setAttribute('aria-expanded', String(open));
    if (open) more.removeAttribute('hidden'); else more.setAttribute('hidden', 'until-found');
  };
  var arrange = function () {
    button.hidden = !phone.matches;
    set(!phone.matches);
    var bar = document.querySelector('.tabbar');
    if (bar && phone.matches) button.style.setProperty('--me-bar', bar.offsetHeight + 'px');
  };
  button.addEventListener('click', function () {
    var open = button.getAttribute('aria-expanded') !== 'true';
    if (open) {
      // the text opens below the reader: the page stays where it is, at the text's first line
      var y = window.scrollY;
      set(true);
      window.scrollTo({ top: y, behavior: 'instant' });
      if (more.animate && !calm.matches) more.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    } else {
      // wherever in the text it is folded, the button stays under the finger and the page closes round it
      var before = button.getBoundingClientRect().top;
      set(false);
      window.scrollBy({ top: button.getBoundingClientRect().top - before, behavior: 'instant' });
    }
    measure();
  });
  // a word searched for in the browser, found in the folded text, opens it
  more.addEventListener('beforematch', function () { button.setAttribute('aria-expanded', 'true'); window.setTimeout(measure, 0); });
  if (phone.addEventListener) phone.addEventListener('change', function () { arrange(); measure(); }); else phone.addListener(arrange);
  arrange();
})();

/* On a phone: a window that says the site is seen whole, and better, on a desktop or a laptop.
   It opens every time the site is entered (the owner's wish: not once per phone), on whichever page
   that is; going from one page of the site to another does not open it again. */
(function () {
  'use strict';
  if (typeof HTMLDialogElement === 'undefined' || !window.matchMedia('(max-width: 719px), (max-height: 500px) and (pointer: coarse)').matches) return;
  var KEY = 'pf-note-shown';
  if (document.referrer && document.referrer.indexOf(location.origin + '/') === 0) return;   // came from another page of the site
  var entry = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  try { if (entry && entry.type === 'back_forward' && sessionStorage.getItem(KEY)) return; } catch (e) { /* storage is off: show it */ }
  var TEXT = {
    en: ['Better on a computer', 'Open this site on a desktop or a laptop to see it whole and at its best: every effect, and the work at full size.', 'Continue on the phone', 'Copy the link', 'Link copied'],
    ko: ['PC에서 더 잘 보입니다', 'PC나 노트북으로 접속하시면 모든 효과와 작업물을 제 크기로, 사이트 전체를 더 잘 보실 수 있습니다.', '휴대폰에서 계속 보기', '링크 복사', '링크를 복사했습니다'],
    uz: ['Kompyuterda yaxshiroq ko‘rinadi', 'PC yoki noutbukdan kirsangiz, saytni to‘liq va yaxshiroq ko‘ra olasiz: barcha effektlar va ishlar to‘liq hajmda.', 'Telefonda davom etish', 'Havolani nusxalash', 'Havola nusxalandi'],
    ru: ['На компьютере видно лучше', 'Откройте сайт на компьютере или ноутбуке, и вы увидите его целиком: со всеми эффектами и работами в полном размере.', 'Продолжить на телефоне', 'Скопировать ссылку', 'Ссылка скопирована']
  };
  window.setTimeout(function show() {
    // another window is open just now: wait for it to close rather than never appear
    if (document.querySelector('dialog[open]')) { window.setTimeout(show, 1500); return; }
    var t = TEXT[document.documentElement.getAttribute('lang')] || TEXT.en;
    var note = document.createElement('dialog');
    note.className = 'm-note';
    note.setAttribute('aria-labelledby', 'm-note-title');
    note.innerHTML = '<span class="m-grab" aria-hidden="true"></span><h2 id="m-note-title"></h2><p></p><button type="button" data-stay></button><button type="button" data-copy></button>';
    note.querySelector('h2').textContent = t[0];
    note.querySelector('p').textContent = t[1];
    var stay = note.querySelector('[data-stay]');
    var copy = note.querySelector('[data-copy]');
    stay.textContent = t[2];
    copy.textContent = t[3];
    var seen = function () { try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* private mode */ } };
    stay.addEventListener('click', function () { note.close(); });
    copy.addEventListener('click', function () {
      var done = function () { copy.textContent = t[4]; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.origin + location.pathname).then(done, done);
      else done();
    });
    note.addEventListener('click', function (event) { if (event.target === note) note.close(); });
    note.addEventListener('close', function () { seen(); note.remove(); });
    note.tabIndex = -1;
    document.body.appendChild(note);
    note.showModal();
    note.focus({ preventScroll: true });   // the window itself, so no button wears a focus ring on a phone
  }, 900);
})();
