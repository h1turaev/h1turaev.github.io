/* "Details" without leaving the place. A link to a part of the work (on this page, or on the
   deep-dive page) opens that part in a panel beside the text being read; a link inside the panel
   goes one level deeper in the same panel, with a step back. Closing the panel leaves the reader
   exactly where they were, so nobody is thrown down the page and left to find the way back. */
(function () {
  'use strict';

  var app = document.getElementById('app');
  var main = document.querySelector('main');
  if (!app || !main || typeof HTMLDialogElement === 'undefined' || !window.fetch || !window.DOMParser) return;
  var root = document.documentElement;
  // some hosts show the page's address without ".html": the name is the same page either way
  var here = (location.pathname.split('/').pop() || 'engineering').replace(/\.html$/, '') + '.html';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  var WORDS = {
    en: { back: 'Back to the text', step: 'One step back', own: 'Go to this part on the page', close: 'Close', wait: 'Opening…' },
    ko: { back: '읽던 글로 돌아가기', step: '한 단계 뒤로', own: '페이지에서 이 부분으로 이동', close: '닫기', wait: '여는 중…' },
    uz: { back: 'Matnga qaytish', step: 'Bir qadam orqaga', own: 'Sahifada shu qismga o‘tish', close: 'Yopish', wait: 'Ochilmoqda…' },
    ru: { back: 'Вернуться к тексту', step: 'На шаг назад', own: 'Перейти к этой части на странице', close: 'Закрыть', wait: 'Открывается…' }
  };
  var words = function () { return WORDS[root.getAttribute('lang')] || WORDS.en; };

  var ARROW = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6"/></svg>';
  var CROSS = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';

  var panel = document.createElement('dialog');
  panel.className = 'peek';
  panel.setAttribute('aria-labelledby', 'peek-path');
  panel.innerHTML =
    '<header class="peek-top">' +
      '<button type="button" class="peek-back">' + ARROW + '<span></span></button>' +
      '<p class="peek-path" id="peek-path"></p>' +
      '<button type="button" class="peek-close">' + CROSS + '</button>' +
    '</header>' +
    '<div class="peek-body" tabindex="-1"></div>' +
    '<footer class="peek-foot"><a class="peek-own"></a></footer>';
  app.appendChild(panel);
  var backBtn = panel.querySelector('.peek-back');
  var closeBtn = panel.querySelector('.peek-close');
  var pathText = panel.querySelector('.peek-path');
  var body = panel.querySelector('.peek-body');
  var own = panel.querySelector('.peek-own');

  var stack = [];       // the parts opened one inside another
  var opener = null;    // the link that opened the panel

  var pages = {};
  var load = function (file) {
    if (!pages[file]) pages[file] = fetch(file).then(function (r) { return r.text(); }).then(function (text) { return new DOMParser().parseFromString(text, 'text/html'); });
    return pages[file];
  };
  var find = function (file, id) {
    if (file === here) {
      var el = document.getElementById(id);
      return Promise.resolve(el && el.classList.contains('case') ? { el: el, foreign: false } : null);
    }
    return load(file).then(function (doc) {
      var el = doc.getElementById(id);
      return el && el.classList.contains('case') ? { el: el, foreign: true } : null;
    }, function () { return null; });
  };

  var paint = function () {
    var w = words();
    backBtn.querySelector('span').textContent = stack.length > 1 ? w.step : w.back;
    closeBtn.setAttribute('aria-label', w.close);
    own.textContent = w.own + ' →';
  };
  var show = function (file, id) {
    return find(file, id).then(function (found) {
      if (!found) return false;
      var copy = document.importNode(found.el, true);
      copy.removeAttribute('id');
      Array.prototype.forEach.call(copy.querySelectorAll('[id]'), function (el) { el.removeAttribute('id'); });
      Array.prototype.forEach.call(copy.querySelectorAll('img'), function (img) { img.loading = 'eager'; img.removeAttribute('style'); });
      Array.prototype.forEach.call(copy.querySelectorAll('[style]'), function (el) { el.removeAttribute('style'); });
      copy.classList.remove('flip');
      body.textContent = '';
      body.appendChild(copy);
      // what comes from the other page arrives in Korean and English only
      if (found.foreign && window.PF_translate) window.PF_translate(copy);
      var path = copy.querySelector('.path');
      pathText.textContent = path ? path.textContent.trim() : '';
      own.setAttribute('href', (file === here ? '' : file) + '#' + id);
      body.scrollTop = 0;
      paint();
      return true;
    });
  };
  var open = function (file, id, link) {
    show(file, id).then(function (ok) {
      if (!ok) { location.href = (file === here ? '' : file) + '#' + id; return; }
      if (!panel.open) { opener = link; stack = []; panel.showModal(); }
      stack.push({ file: file, id: id });
      paint();
      body.focus({ preventScroll: true });
    });
  };

  backBtn.addEventListener('click', function () {
    if (stack.length > 1) {
      stack.pop();
      var prev = stack[stack.length - 1];
      show(prev.file, prev.id);
    } else {
      panel.close();
    }
  });
  closeBtn.addEventListener('click', function () { panel.close(); });
  panel.addEventListener('click', function (event) { if (event.target === panel) panel.close(); });
  panel.addEventListener('close', function () {
    stack = [];
    body.textContent = '';
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  });
  // "go to this part on the page" is a real jump: the place being read is remembered first
  own.addEventListener('click', function () {
    if (window.PF_where) window.PF_where.remember();
    panel.close();
  });
  new MutationObserver(function () { if (panel.open) panel.close(); }).observe(root, { attributes: true, attributeFilter: ['lang'] });

  // Links in the text (and in the panel itself) that lead to a part open it here.
  document.addEventListener('click', function (event) {
    var a = event.target.closest ? event.target.closest('a[href]') : null;
    if (!a || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    if (!(main.contains(a) || body.contains(a))) return;
    if (a.closest('.hero, .where')) return;                 // the index at the top is a table of contents: it jumps
    var m = /^([a-z-]+\.html)?#([\w-]+)$/.exec(a.getAttribute('href'));
    if (!m) return;
    var file = m[1] || here;
    if (file !== here && !/^(details|engineering)\.html$/.test(file)) return;
    if (file === here) {
      var target = document.getElementById(m[2]);
      if (!target || !target.classList.contains('case') || target.contains(a)) return;
    }
    event.preventDefault();
    open(file, m[2], a);
  }, true);
})();
