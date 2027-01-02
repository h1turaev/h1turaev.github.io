/* A project page on a phone opens on the site itself, edge to edge across the screen, as if the
   visitor were holding it. While they scroll, the page inside scrolls with them and the words
   about it arrive from beyond the screen's edges, one card at a time: what it is, what it does,
   what matters in it. On a wide screen nothing here changes the layout. */
(function () {
  'use strict';

  var hero = document.querySelector('.pj .pj-hero');
  if (!hero) return;
  var show = hero.querySelector('.pj-show');
  var band = hero.querySelector('.band');
  var img = show && show.querySelector('.pj-phone img');
  var header = document.querySelector('.top');
  if (!show || !band || !img || !header) return;

  var phone = window.matchMedia('(max-width: 719px)');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var root = document.documentElement;

  // The words become three cards. On a wide screen a card is not a box at all (display: contents).
  var card = function (name, nodes) {
    var box = document.createElement('div');
    box.className = 'm-card ' + name;
    nodes[0].parentNode.insertBefore(box, nodes[0]);
    nodes.forEach(function (node) { box.appendChild(node); });
    return box;
  };
  var pitch = band.querySelector('.pj-pitch');
  var points = band.querySelector('.pj-points');
  var head = Array.prototype.filter.call(band.children, function (el) { return el !== pitch && el !== points; });
  var cards = [];
  if (head.length) cards.push(card('m-card-a', head));
  if (pitch) cards.push(card('m-card-b', [pitch]));
  if (points) cards.push(card('m-card-c', [points]));

  // One stage holds the screen and the cards; on a phone it stays in place while the page scrolls.
  var stage = document.createElement('div');
  stage.className = 'm-stage';
  hero.insertBefore(stage, hero.firstChild);
  stage.appendChild(band);
  stage.appendChild(show);

  var CUE = { en: 'Scroll down', ko: '아래로 스크롤', uz: 'Pastga aylantiring', ru: 'Листайте вниз' };
  var cue = document.createElement('p');
  cue.className = 'm-cue';
  cue.setAttribute('aria-hidden', 'true');
  cue.innerHTML = '<span></span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
  stage.appendChild(cue);
  var word = function () { cue.querySelector('span').textContent = CUE[root.getAttribute('lang')] || CUE.en; };
  word();
  new MutationObserver(word).observe(root, { attributes: true, attributeFilter: ['lang'] });

  var part = function (p, from, to) { return Math.max(0, Math.min(1, (p - from) / (to - from))); };
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
  // each card: where it comes from, when it arrives, when it leaves (the last one stays)
  var PLAN = [
    { side: -1, come: [0.06, 0.2], leave: [0.36, 0.46] },
    { side: 1, come: [0.44, 0.58], leave: [0.68, 0.78] },
    { side: -1, come: [0.76, 0.9], leave: null }
  ];

  var on = false;
  var place = function () {
    if (!on) return;
    var top = header.getBoundingClientRect().bottom;
    hero.style.setProperty('--m-top', Math.round(top) + 'px');
    var track = hero.getBoundingClientRect();
    var room = track.height - stage.offsetHeight;
    var p = room > 0 ? Math.max(0, Math.min(1, (top - track.top) / room)) : 0;
    // the page inside the screen scrolls with the visitor
    img.style.objectPosition = '50% ' + (p * 34).toFixed(2) + '%';
    cue.style.opacity = String(1 - part(p, 0, 0.05));
    var last = cards.length - 1;
    cards.forEach(function (box, i) {
      var plan = PLAN[i] || PLAN[PLAN.length - 1];
      var x = (1 - ease(part(p, plan.come[0], plan.come[1]))) * 112 * plan.side;
      if (plan.leave && i !== last) x += ease(part(p, plan.leave[0], plan.leave[1])) * 112 * plan.side;
      box.style.transform = 'translate3d(' + x.toFixed(2) + '%, 0, 0)';
      box.style.visibility = Math.abs(x) > 110 ? 'hidden' : 'visible';
    });
  };
  var queued = false;
  var ask = function () {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(function () { queued = false; place(); });
  };
  var arrange = function () {
    var moving = phone.matches && !calm.matches;
    on = moving;
    hero.classList.toggle('m-open', phone.matches);
    hero.classList.toggle('m-still', phone.matches && calm.matches);
    if (!moving) {
      img.style.objectPosition = '';
      cue.style.opacity = '';
      cards.forEach(function (box) { box.style.transform = ''; box.style.visibility = ''; });
    }
    place();
  };
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask);
  window.addEventListener('load', ask);
  if (phone.addEventListener) { phone.addEventListener('change', arrange); calm.addEventListener('change', arrange); }
  arrange();
})();
