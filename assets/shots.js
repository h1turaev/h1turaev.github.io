/* "Pictures": every page of the project in one place on its page, for a visitor who only wants
   to look. Each page is shown the way it is used: the desktop version in a window, the phone
   version in a phone, side by side and in different sizes down the page. One opens at full size
   (a window you scroll, or a phone you scroll), with the other pages a step away.
   The list of pictures comes from assets/shots/<project>.js. */
(function () {
  'use strict';

  var pj = document.querySelector('.pj');
  var data = window.PF_SHOTS;
  if (!pj || !data || !data.pages || !data.pages.length || typeof HTMLDialogElement === 'undefined') return;
  var root = document.documentElement;

  var WORDS = {
    en: { title: 'Pictures', lead: 'Every page of the project, on a desktop and on a phone. Open one to scroll through it.', all: 'All', desk: 'Desktop', phone: 'Phone', site: 'The site', office: 'Back office', prev: 'Previous page', next: 'Next page', close: 'Close', of: 'of', openDesk: 'Open on a desktop', openPhone: 'Open on a phone' },
    ko: { title: '사진', lead: '프로젝트의 모든 페이지를 PC와 휴대폰 화면으로 모았습니다. 눌러서 스크롤해 보세요.', all: '전체', desk: 'PC', phone: '휴대폰', site: '사이트', office: '관리자 화면', prev: '이전 페이지', next: '다음 페이지', close: '닫기', of: '/', openDesk: 'PC 화면으로 열기', openPhone: '휴대폰 화면으로 열기' },
    uz: { title: 'Rasmlar', lead: 'Loyihaning hamma sahifasi, kompyuterda va telefonda. Bosib oching va aylantirib ko‘ring.', all: 'Hammasi', desk: 'Kompyuter', phone: 'Telefon', site: 'Sayt', office: 'Boshqaruv paneli', prev: 'Oldingi sahifa', next: 'Keyingi sahifa', close: 'Yopish', of: '/', openDesk: 'Kompyuter ko‘rinishida ochish', openPhone: 'Telefon ko‘rinishida ochish' },
    ru: { title: 'Снимки', lead: 'Все страницы проекта, на компьютере и на телефоне. Откройте и пролистайте.', all: 'Все', desk: 'Компьютер', phone: 'Телефон', site: 'Сайт', office: 'Админ-панель', prev: 'Предыдущая страница', next: 'Следующая страница', close: 'Закрыть', of: 'из', openDesk: 'Открыть как на компьютере', openPhone: 'Открыть как на телефоне' }
  };
  var lang = function () { return root.getAttribute('lang') || 'en'; };
  var words = function () { return WORDS[lang()] || WORDS.en; };
  var capOf = function (p) { return (p.cap && (p.cap[lang()] || p.cap.en)) || ''; };

  var pages = data.pages;
  var filter = 'all';

  // ---- the section ----
  var section = document.createElement('div');
  section.className = 'shots';
  section.id = 'pictures';
  section.innerHTML = '<div class="shots-head"><h3 class="shots-title"></h3><p class="shots-lead"></p></div><div class="shots-tabs" role="group"></div><div class="shots-body"></div>';
  var anchor = pj.querySelector('.tech-head');
  var wrap = anchor ? anchor.parentNode : (pj.querySelector('.wrap') || pj);
  wrap.insertBefore(section, anchor);
  var body = section.querySelector('.shots-body');
  var tabs = section.querySelector('.shots-tabs');

  // The sizes pages take, one after another: a large one across, two halves, three thirds, a large one
  // mirrored. No two rows in a row look alike.
  var SIZES = ['big', 'half', 'half flip', 'third', 'third', 'third flip', 'big flip', 'half flip', 'half'];

  var frames = [];   // every picture on show: { page, kind, button }
  var draw = function () {
    var w = words();
    section.querySelector('.shots-title').textContent = w.title;
    section.querySelector('.shots-lead').textContent = w.lead;
    var count = function (kind) { return pages.filter(function (p) { return kind === 'all' ? true : !!p[kind]; }).length; };
    tabs.textContent = '';
    [['all', w.all], ['desk', w.desk], ['phone', w.phone]].forEach(function (pair) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'shots-tab';
      b.setAttribute('aria-pressed', String(filter === pair[0]));
      b.innerHTML = '<span></span><small></small>';
      b.querySelector('span').textContent = pair[1];
      b.querySelector('small').textContent = String(count(pair[0]));
      b.addEventListener('click', function () { filter = pair[0]; draw(); });
      tabs.appendChild(b);
    });
    body.textContent = '';
    body.className = 'shots-body only-' + filter;
    frames = [];
    ['site', 'office'].forEach(function (group) {
      var list = pages.filter(function (p) { return (p.group || 'site') === group && (filter === 'all' || p[filter]); });
      if (!list.length) return;
      if (pages.some(function (p) { return p.group === 'office'; })) {
        var h = document.createElement('h4');
        h.className = 'shots-group';
        h.textContent = w[group];
        body.appendChild(h);
      }
      var grid = document.createElement('ul');
      grid.className = 'shots-grid';
      list.forEach(function (p, i) {
        var li = document.createElement('li');
        li.className = 'duo ' + SIZES[i % SIZES.length] + (p.desk && p.phone ? ' both' : p.desk ? ' desk-only' : ' phone-only');
        var make = function (kind) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = kind === 'desk' ? 'deskwin' : 'handset';
          b.setAttribute('aria-label', (kind === 'desk' ? w.openDesk : w.openPhone) + ': ' + capOf(p));
          var img = document.createElement('img');
          img.loading = 'lazy';
          img.decoding = 'async';
          img.alt = '';
          img.src = p[kind].thumb;
          if (kind === 'desk') { var bar = document.createElement('span'); bar.className = 'win-bar'; bar.innerHTML = '<i></i><i></i><i></i>'; b.appendChild(bar); }
          else { var row = document.createElement('span'); row.className = 'handset-row'; row.style.background = p.phone.bar || '#111113'; b.appendChild(row); }
          b.appendChild(img);
          var at = frames.length;
          frames.push({ page: p, kind: kind, button: b });
          b.addEventListener('click', function () { open(at); });
          return b;
        };
        if (p.desk && filter !== 'phone') li.appendChild(make('desk'));
        if (p.phone && filter !== 'desk') li.appendChild(make('phone'));
        var cap = document.createElement('p');
        cap.className = 'duo-cap';
        cap.textContent = capOf(p);
        li.appendChild(cap);
        grid.appendChild(li);
      });
      body.appendChild(grid);
    });
    if (box.open) show(at);
  };

  // ---- one page at full size: a window to scroll, or a phone to scroll ----
  var box = document.createElement('dialog');
  box.className = 'pv';
  var ICON = { close: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>', prev: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', next: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' };
  box.innerHTML =
    '<header class="pv-top"><p class="pv-count"></p><p class="pv-cap"></p><div class="pv-kind" role="group"><button type="button" data-kind="desk"></button><button type="button" data-kind="phone"></button></div><button type="button" class="pv-close">' + ICON.close + '</button></header>' +
    '<div class="pv-stage"><div class="pv-device"><span class="win-bar" aria-hidden="true"><i></i><i></i><i></i></span><span class="handset-row" aria-hidden="true"></span><div class="pv-scroll" tabindex="-1"><img alt=""/></div></div></div>' +
    '<button type="button" class="pv-nav pv-prev">' + ICON.prev + '</button><button type="button" class="pv-nav pv-next">' + ICON.next + '</button>';
  document.body.appendChild(box);
  var big = box.querySelector('.pv-scroll img');
  var scroller = box.querySelector('.pv-scroll');
  var at = 0;
  var opener = null;
  var show = function (i) {
    at = i;
    var f = frames[i];
    if (!f) return;
    var w = words();
    box.classList.toggle('pv-phone', f.kind === 'phone');
    box.classList.remove('pv-zoomed');
    big.src = f.page[f.kind].full;
    box.querySelector('.handset-row').style.background = (f.page.phone && f.page.phone.bar) || '#111113';
    big.alt = capOf(f.page);
    box.querySelector('.pv-cap').textContent = capOf(f.page);
    box.querySelector('.pv-count').textContent = (i + 1) + ' ' + w.of + ' ' + frames.length;
    box.querySelector('.pv-prev').setAttribute('aria-label', w.prev);
    box.querySelector('.pv-next').setAttribute('aria-label', w.next);
    box.querySelector('.pv-close').setAttribute('aria-label', w.close);
    var kinds = box.querySelectorAll('.pv-kind button');
    kinds[0].textContent = w.desk;
    kinds[1].textContent = w.phone;
    kinds[0].hidden = !f.page.desk || filter === 'phone';
    kinds[1].hidden = !f.page.phone || filter === 'desk';
    kinds[0].setAttribute('aria-pressed', String(f.kind === 'desk'));
    kinds[1].setAttribute('aria-pressed', String(f.kind === 'phone'));
    box.querySelector('.pv-kind').hidden = kinds[0].hidden || kinds[1].hidden;
    scroller.scrollTop = 0;
    scroller.scrollLeft = 0;
  };
  var step = function (d) { show((at + d + frames.length) % frames.length); };
  var open = function (i) {
    opener = frames[i].button;
    show(i);
    box.showModal();
    scroller.focus({ preventScroll: true });
  };
  box.querySelector('.pv-prev').addEventListener('click', function () { step(-1); });
  box.querySelector('.pv-next').addEventListener('click', function () { step(1); });
  box.querySelector('.pv-close').addEventListener('click', function () { box.close(); });
  Array.prototype.forEach.call(box.querySelectorAll('.pv-kind button'), function (b) {
    b.addEventListener('click', function () {
      // the same page, as the other device shows it
      var want = b.getAttribute('data-kind');
      var page = frames[at].page;
      for (var i = 0; i < frames.length; i++) if (frames[i].page === page && frames[i].kind === want) { show(i); return; }
    });
  });
  box.addEventListener('click', function (event) { if (event.target === box || event.target.classList.contains('pv-stage')) box.close(); });
  box.addEventListener('close', function () { if (opener && opener.isConnected) opener.focus({ preventScroll: true }); });
  box.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
  });
  // a desktop page on a narrow screen: a tap brings it close, another tap shows it whole again
  big.addEventListener('click', function () { if (!box.classList.contains('pv-phone') && window.innerWidth < 720) { box.classList.toggle('pv-zoomed'); scroller.scrollLeft = 0; } });
  var from = null;
  scroller.addEventListener('touchstart', function (event) { from = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null; }, { passive: true });
  scroller.addEventListener('touchend', function (event) {
    if (!from || box.classList.contains('pv-zoomed')) return;
    var dx = event.changedTouches[0].clientX - from.x;
    var dy = event.changedTouches[0].clientY - from.y;
    from = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  draw();
  new MutationObserver(function () { draw(); }).observe(root, { attributes: true, attributeFilter: ['lang'] });
})();
