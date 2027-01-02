/* Language switch for the engineering and project pages. Korean and English are written in the
   page itself. Uzbek and Russian come from assets/i18n/<language>.js, fetched the first time one
   is chosen, and are set beside each English text. A text that has no translation stays in
   English. The choice is shared with the landing page. */
(function () {
  'use strict';

  var app = document.getElementById('app');
  if (!app) return;

  var LANGS = ['ko', 'en', 'uz', 'ru'];
  var FETCHED = { uz: true, ru: true };
  var VERSION = '3';
  var buttons = document.querySelectorAll('.lang button');
  var current = 'en';
  var built = {};
  var waiting = {};

  function keyOf(text) {
    var h = 0x811c9dc5;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36) + '.' + text.length;
  }

  // The English texts are read now, before another script turns a title into single letters.
  var sources = [];
  Array.prototype.forEach.call(app.querySelectorAll('[lang="en"]'), function (el) {
    var text = el.innerHTML.replace(/\s+/g, ' ').trim();
    if (text) sources.push({ el: el, key: keyOf(text), missing: {} });
  });

  function fetchLanguage(lang, done) {
    var store = window.PF_I18N || (window.PF_I18N = {});
    if (store[lang]) { done(); return; }
    if (waiting[lang]) { waiting[lang].push(done); return; }
    waiting[lang] = [done];
    var script = document.createElement('script');
    script.src = 'assets/i18n/' + lang + '.js?v=' + VERSION;
    script.onload = script.onerror = function () {
      var list = waiting[lang];
      waiting[lang] = null;
      list.forEach(function (fn) { fn(); });
    };
    document.head.appendChild(script);
  }

  function build(lang) {
    var table = (window.PF_I18N || {})[lang];
    if (built[lang] || !table) return;
    built[lang] = true;
    sources.forEach(function (source) {
      var html = table[source.key];
      if (typeof html !== 'string') { source.missing[lang] = true; return; }
      var copy = source.el.cloneNode(false);
      copy.removeAttribute('id');
      copy.setAttribute('lang', lang);
      copy.innerHTML = html;
      source.el.parentNode.insertBefore(copy, source.el.nextSibling);
      if (window.PF_splitLetters && copy.closest('.band h2, .hero h1')) window.PF_splitLetters(copy);
    });
  }

  function show(lang) {
    current = lang;
    app.setAttribute('data-l', lang);
    document.documentElement.setAttribute('lang', lang);
    buttons.forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-set') === lang));
    });
    // An English text with no translation (or whose language file has not arrived) stays on show.
    sources.forEach(function (source) {
      var stays = FETCHED[lang] && (!built[lang] || source.missing[lang]);
      source.el.setAttribute('lang', stays ? lang : 'en');
    });
  }

  function setLang(lang) {
    if (LANGS.indexOf(lang) < 0) lang = 'en';
    try { localStorage.setItem('pf-lang', lang); } catch (e) { /* private mode */ }
    if (!FETCHED[lang] || built[lang]) { show(lang); return; }
    show(lang);
    fetchLanguage(lang, function () {
      build(lang);
      if (current === lang) show(lang);
    });
  }

  function fromBrowser() {
    var nav = (navigator.language || 'en').toLowerCase().slice(0, 2);
    return LANGS.indexOf(nav) >= 0 ? nav : 'en';
  }

  var start = null;
  try { start = localStorage.getItem('pf-lang'); } catch (e) { /* private mode */ }
  if (LANGS.indexOf(start) < 0) start = fromBrowser();
  var asked = (location.hash || '').slice(1);
  if (LANGS.indexOf(asked) >= 0) start = asked;
  setLang(start);

  buttons.forEach(function (button) {
    button.addEventListener('click', function () { setLang(button.getAttribute('data-set')); });
  });

  // A piece of page brought in later (a part opened in the side panel from the deep-dive page)
  // goes through the same steps: in Uzbek and Russian each English text gets its translation set
  // beside it, and a text with no translation stays on show.
  window.PF_translate = function (root) {
    var lang = current;
    if (!FETCHED[lang]) return;
    var table = (window.PF_I18N || {})[lang] || {};
    Array.prototype.forEach.call(root.querySelectorAll('[lang="en"]'), function (el) {
      var text = el.innerHTML.replace(/\s+/g, ' ').trim();
      if (!text) return;
      var html = table[keyOf(text)];
      if (typeof html !== 'string') { el.setAttribute('lang', lang); return; }
      var copy = el.cloneNode(false);
      copy.removeAttribute('id');
      copy.setAttribute('lang', lang);
      copy.innerHTML = html;
      el.parentNode.insertBefore(copy, el.nextSibling);
    });
  };
})();
